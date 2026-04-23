import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PodcastService } from '../../src/renderer/src/services/PodcastService'

const validFeedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>The Blues Kitchen</title>
    <description>Podcast description</description>
    <item>
      <guid>episode-1</guid>
      <title>Episode One</title>
      <description>Episode one description</description>
      <pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate>
      <itunes:duration>42:15</itunes:duration>
      <enclosure url="https://cdn.example.com/ep1.mp3" type="audio/mpeg" />
    </item>
    <item>
      <guid>episode-2</guid>
      <title>Episode Two</title>
      <description>Episode two description</description>
      <pubDate>Tue, 02 Jan 2024 10:00:00 GMT</pubDate>
      <itunes:duration>3600</itunes:duration>
      <enclosure url="https://cdn.example.com/ep2.mp3" type="audio/mpeg" />
    </item>
  </channel>
</rss>`

const controradioProgramPageHtml = `<!doctype html>
<html>
  <body>
    <a href="https://podcast.controradio.it/channel-files/controradio-popolo-del-blues/files/podcasts/1/popolodelblues/popolodelblues_16-04-2026_21-30.mp3">
      Il Popolo del Blues - del 16/04/2026 ore 21:30
    </a>
    <a href="https://podcast.controradio.it/channel-files/controradio-popolo-del-blues/files/podcasts/1/popolodelblues/popolodelblues_09-04-2026_21-30.mp3">
      Il Popolo del Blues - del 09/04/2026 ore 21:30
    </a>
  </body>
</html>`

describe('PodcastService', () => {
  let podcastService

  beforeEach(() => {
    podcastService = new PodcastService()
    podcastService.cacheTtlMs = 1000
    vi.restoreAllMocks()
  })

  it('parses a valid RSS feed and normalizes episodes', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => validFeedXml
    }))

    const feed = await podcastService.getFeed('radiopopolare-blues-e-dintorni')

    expect(feed.podcast.name).toBe('The Blues Kitchen')
    expect(feed.episodes).toHaveLength(2)
    expect(feed.episodes[0].title).toBe('Episode Two')
    expect(feed.episodes[0].duration).toBe(3600)
    expect(feed.episodes[1].duration).toBe(2535)
    expect(feed.episodes[0].audioUrl).toBe('https://cdn.example.com/ep2.mp3')
  })

  it('throws on malformed feed XML', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '<rss><channel><item></rss>'
    }))

    await expect(podcastService.getFeed('radiopopolare-blues-e-dintorni')).rejects.toThrow('Malformed RSS feed')
  })

  it('filters out episodes without an enclosure URL', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => `<?xml version="1.0"?><rss><channel><title>Show</title><item><title>No Audio</title></item></channel></rss>`
    }))

    const feed = await podcastService.getFeed('radiopopolare-blues-e-dintorni')
    expect(feed.episodes).toHaveLength(0)
  })

  it('falls back to IPC when direct fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('CORS')))
    window.electron.ipcRenderer.invoke.mockResolvedValue(validFeedXml)

    const feed = await podcastService.getFeed('radiopopolare-blues-e-dintorni')

    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'podcast:get-feed',
      'https://podcast.radiopopolare.it/podcast/popolare-bluesedintorni.xml'
    )
    expect(feed.episodes).toHaveLength(2)
  })

  it('uses in-memory cache for repeated getFeed calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => validFeedXml
    })

    vi.stubGlobal('fetch', fetchMock)

    await podcastService.getFeed('radiopopolare-blues-e-dintorni')
    await podcastService.getFeed('radiopopolare-blues-e-dintorni')

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('refreshFeed bypasses cache and refetches feed', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => validFeedXml
    })

    vi.stubGlobal('fetch', fetchMock)

    await podcastService.getFeed('radiopopolare-blues-e-dintorni')
    await podcastService.refreshFeed('radiopopolare-blues-e-dintorni')

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('refetches feed when cache ttl is expired', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => validFeedXml
    })

    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(Date, 'now').mockReturnValueOnce(0).mockReturnValueOnce(2500)

    await podcastService.getFeed('radiopopolare-blues-e-dintorni')
    await podcastService.getFeed('radiopopolare-blues-e-dintorni')

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('parses relative enclosure urls and fallback link urls', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0">
        <channel>
          <title>Show</title>
          <item>
            <title>Relative Enclosure</title>
            <enclosure url="/audio/ep1.mp3" type="audio/mpeg" />
          </item>
          <item>
            <title>Link Fallback</title>
            <link>/audio/ep2.mp3</link>
          </item>
        </channel>
      </rss>`
    }))

    const feed = await podcastService.getFeed('radiopopolare-blues-e-dintorni')
    expect(feed.episodes).toHaveLength(2)
    expect(feed.episodes[0].audioUrl).toContain('/audio/ep1.mp3')
    expect(feed.episodes[1].audioUrl).toContain('/audio/ep2.mp3')
  })

  it('parses podcast episodes from HTML program page fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      text: async () => controradioProgramPageHtml
    }))

    const feed = await podcastService.getFeed('controradio-popolo-del-blues')

    expect(feed.podcast.name).toBe('Il Popolo del Blues')
    expect(feed.episodes).toHaveLength(2)
    expect(feed.episodes[0].title).toContain('16/04/2026')
    expect(feed.episodes[0].audioUrl).toContain('popolodelblues_16-04-2026_21-30.mp3')
    expect(feed.episodes[0].publishedAt).not.toBe(null)
  })
})
