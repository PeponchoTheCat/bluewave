import { PODCASTS } from '../data/stations'

const XML_ACCEPT_HEADER = 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
const FEED_CACHE_TTL_MS = 5 * 60 * 1000

const toAbsoluteUrl = (value, baseUrl) => {
  if (!value || typeof value !== 'string') return null

  try {
    return new URL(value.trim(), baseUrl).toString()
  } catch {
    return null
  }
}

const parseDurationToSeconds = (value) => {
  if (!value || typeof value !== 'string') return null

  const trimmed = value.trim()
  if (!trimmed) return null

  if (/^\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10)
  }

  const parts = trimmed.split(':').map(part => Number.parseInt(part, 10))
  if (parts.some(Number.isNaN)) return null

  if (parts.length === 2) {
    return (parts[0] * 60) + parts[1]
  }

  if (parts.length === 3) {
    return (parts[0] * 3600) + (parts[1] * 60) + parts[2]
  }

  return null
}

const extractNodeTextByLocalName = (rootNode, localNames) => {
  if (!rootNode) return null

  const localNameSet = new Set(localNames)
  const allNodes = rootNode.getElementsByTagName('*')

  for (const node of allNodes) {
    if (localNameSet.has(node.localName)) {
      const text = node.textContent?.trim()
      if (text) return text
    }
  }

  return null
}

const extractEpisodeImage = (itemNode, channelNode) => {
  const itemNodes = itemNode?.getElementsByTagName('*') ?? []

  for (const node of itemNodes) {
    if (node.localName === 'image') {
      const href = node.getAttribute('href')?.trim()
      if (href) return href
    }
  }

  const channelNodes = channelNode?.getElementsByTagName('*') ?? []
  for (const node of channelNodes) {
    if (node.localName === 'image') {
      const href = node.getAttribute('href')?.trim()
      if (href) return href
    }
  }

  const imageUrl = channelNode?.querySelector('image > url')?.textContent?.trim()
  return imageUrl || null
}

const normalizeEpisode = (itemNode, podcast, defaultImage, channelNode, index) => {
  const podcastId = podcast.id
  const title = extractNodeTextByLocalName(itemNode, ['title']) || 'Untitled episode'
  const guid = extractNodeTextByLocalName(itemNode, ['guid'])
  const pubDate = extractNodeTextByLocalName(itemNode, ['pubDate'])
  const description = extractNodeTextByLocalName(itemNode, ['description', 'encoded'])
  const durationValue = extractNodeTextByLocalName(itemNode, ['duration'])

  const enclosureNode = itemNode.querySelector('enclosure')
  const mediaContentNode = Array.from(itemNode.getElementsByTagName('*')).find(node => node.localName === 'content')
  const linkUrl = extractNodeTextByLocalName(itemNode, ['link'])
  const rawAudioUrl = enclosureNode?.getAttribute('url')?.trim() || mediaContentNode?.getAttribute('url')?.trim() || linkUrl || null
  const audioUrl = toAbsoluteUrl(rawAudioUrl, podcast.feedUrl)

  if (!audioUrl) return null

  let publishedAt = null
  if (pubDate) {
    const parsed = new Date(pubDate)
    if (!Number.isNaN(parsed.valueOf())) {
      publishedAt = parsed.toISOString()
    }
  }

  const fallbackId = `${podcastId}-episode-${index + 1}`

  return {
    id: guid || audioUrl || fallbackId,
    podcastId,
    title,
    audioUrl,
    publishedAt,
    duration: parseDurationToSeconds(durationValue),
    description: description || '',
    image: extractEpisodeImage(itemNode, channelNode) || defaultImage
  }
}

const parsePublishedAtFromTitle = (titleText) => {
  if (!titleText || typeof titleText !== 'string') return null

  const match = titleText.match(/(\d{2})\/(\d{2})\/(\d{4})/)
  if (!match) return null

  const day = Number.parseInt(match[1], 10)
  const month = Number.parseInt(match[2], 10)
  const year = Number.parseInt(match[3], 10)

  const date = new Date(Date.UTC(year, month - 1, day))
  if (Number.isNaN(date.valueOf())) return null
  return date.toISOString()
}

const normalizeProgramPageEpisodes = (htmlDoc, podcast) => {
  const audioSourceNodes = Array.from(htmlDoc.querySelectorAll('audio source[src]'))
  const sourceAnchors = audioSourceNodes.map((sourceNode) => ({
    url: sourceNode.getAttribute('src') || '',
    title: sourceNode.closest('article, li, section, div')?.textContent?.trim() || sourceNode.getAttribute('title') || ''
  }))

  const mp3LinkNodes = Array.from(htmlDoc.querySelectorAll('a[href]'))
    .filter((node) => {
      const href = node.getAttribute('href') || ''
      return href.includes('.mp3')
    })
    .map((node) => ({
      url: node.getAttribute('href') || '',
      title: node.textContent?.trim() || ''
    }))

  const episodeCandidates = [...sourceAnchors, ...mp3LinkNodes]

  const dedupe = new Set()
  const episodes = []

  for (const [index, candidate] of episodeCandidates.entries()) {
    const audioUrl = toAbsoluteUrl(candidate.url, podcast.feedUrl)
    if (!audioUrl || dedupe.has(audioUrl)) continue

    dedupe.add(audioUrl)

    const title = candidate.title || `Episode ${index + 1}`
    const publishedAt = parsePublishedAtFromTitle(title)

    episodes.push({
      id: audioUrl,
      podcastId: podcast.id,
      title,
      audioUrl,
      publishedAt,
      duration: null,
      description: title,
      image: null
    })
  }

  return episodes.sort((a, b) => {
    if (!a.publishedAt && !b.publishedAt) return 0
    if (!a.publishedAt) return 1
    if (!b.publishedAt) return -1
    return b.publishedAt.localeCompare(a.publishedAt)
  })
}

export class PodcastService {
  constructor() {
    this.feedCache = new Map()
    this.cacheTtlMs = FEED_CACHE_TTL_MS
  }

  getPodcastById(podcastId) {
    return PODCASTS.find(podcast => podcast.id === podcastId) || null
  }

  async fetchFeedText(feedUrl) {
    if (typeof fetch === 'function') {
      try {
        const response = await fetch(feedUrl, {
          headers: {
            Accept: XML_ACCEPT_HEADER
          }
        })

        if (response.ok) {
          const xmlText = await response.text()
          if (typeof xmlText === 'string' && xmlText.trim().length > 0) {
            return xmlText
          }
        }
      } catch {
        // Try IPC fallback.
      }
    }

    if (window?.electron?.ipcRenderer?.invoke) {
      const xmlText = await window.electron.ipcRenderer.invoke('podcast:get-feed', feedUrl)
      if (typeof xmlText === 'string' && xmlText.trim().length > 0) {
        return xmlText
      }
    }

    throw new Error('Unable to load podcast feed')
  }

  parseFeed(xmlText, podcast) {
    const parser = new DOMParser()
    const isLikelyHtml = /<html|<!doctype html/i.test(xmlText)

    if (isLikelyHtml) {
      const htmlDoc = parser.parseFromString(xmlText, 'text/html')
      const episodes = normalizeProgramPageEpisodes(htmlDoc, podcast)

      if (episodes.length === 0) {
        throw new Error('Invalid podcast program page')
      }

      return {
        podcast: {
          id: podcast.id,
          name: podcast.name,
          feedUrl: podcast.feedUrl,
          description: podcast.description || '',
          image: null
        },
        episodes
      }
    }

    const xmlDoc = parser.parseFromString(xmlText, 'application/xml')

    if (xmlDoc.querySelector('parsererror')) {
      throw new Error('Malformed RSS feed')
    }

    const channelNode = xmlDoc.querySelector('channel')
    if (!channelNode) {
      throw new Error('Invalid RSS feed')
    }

    const podcastTitle = extractNodeTextByLocalName(channelNode, ['title']) || podcast.name
    const podcastDescription = extractNodeTextByLocalName(channelNode, ['description']) || podcast.description || ''
    const podcastImage = extractEpisodeImage(null, channelNode)

    const itemNodes = Array.from(channelNode.querySelectorAll('item'))
    const episodes = itemNodes
      .map((itemNode, index) => normalizeEpisode(itemNode, podcast, podcastImage, channelNode, index))
      .filter(Boolean)
      .sort((a, b) => {
        if (!a.publishedAt && !b.publishedAt) return 0
        if (!a.publishedAt) return 1
        if (!b.publishedAt) return -1
        return b.publishedAt.localeCompare(a.publishedAt)
      })

    return {
      podcast: {
        id: podcast.id,
        name: podcastTitle,
        feedUrl: podcast.feedUrl,
        description: podcastDescription,
        image: podcastImage
      },
      episodes
    }
  }

  async refreshFeed(podcastId) {
    const podcast = this.getPodcastById(podcastId)
    if (!podcast?.feedUrl) {
      throw new Error('Podcast feed not configured')
    }

    const xmlText = await this.fetchFeedText(podcast.feedUrl)
    const normalizedFeed = this.parseFeed(xmlText, podcast)

    this.feedCache.set(podcastId, {
      data: normalizedFeed,
      fetchedAt: Date.now()
    })
    return normalizedFeed
  }

  async getFeed(podcastId) {
    const cached = this.feedCache.get(podcastId)
    if (cached?.data && Number.isFinite(cached.fetchedAt)) {
      const ageMs = Date.now() - cached.fetchedAt
      if (ageMs < this.cacheTtlMs) {
        return cached.data
      }
    }

    return this.refreshFeed(podcastId)
  }
}

export const podcastService = new PodcastService()
