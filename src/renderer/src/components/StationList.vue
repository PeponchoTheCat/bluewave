<script setup>
import { Play, Heart } from 'lucide-vue-next'

defineProps({
  items: {
    type: Array,
    required: true
  },
  activeId: {
    type: String,
    default: null
  },
  favorites: {
    type: Array,
    default: () => []
  }
})

defineEmits(['select', 'toggleFavorite'])
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    <div
      v-for="item in items"
      :key="item.id"
      @click="$emit('select', item)"
      :class="[
        'group p-6 rounded-2xl bg-slate-900/40 border transition-all duration-500 cursor-pointer relative',
        activeId === item.id
          ? 'border-blue-500/50 bg-slate-900/80 shadow-lg shadow-blue-500/5'
          : 'border-slate-800/50 hover:border-blue-500/30 hover:bg-slate-900/60'
      ]"
    >
      <!-- Favorite Button Overlay -->
      <button
        @click.stop="$emit('toggleFavorite', item.id)"
        :class="[
          'absolute top-4 right-4 z-20 p-2 rounded-full transition-all duration-300',
          favorites.includes(item.id)
            ? 'text-red-500 bg-red-500/10'
            : 'text-slate-500 hover:text-slate-300 bg-transparent hover:bg-slate-800'
        ]"
      >
        <Heart :class="['w-5 h-5', favorites.includes(item.id) ? 'fill-current' : '']" />
      </button>

      <div class="flex items-start gap-3 mb-4">
        <div class="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center shrink-0">
          <Play class="w-4 h-4 text-slate-300 fill-current" />
        </div>

        <div class="space-y-1 min-w-0 flex-1">
        <h3 :class="['font-bold transition-colors truncate pr-8', activeId === item.id ? 'text-blue-400' : 'text-slate-100 group-hover:text-blue-400']">
          {{ item.name }}
        </h3>
        <p class="text-xs text-slate-500 font-medium truncate">{{ item.artist }}</p>
          <p class="text-xs text-slate-400 line-clamp-2 mt-2 leading-relaxed opacity-0 group-hover:opacity-100 transition-opacity duration-500">
          {{ item.description }}
        </p>
        </div>

        <div v-if="activeId === item.id" class="pt-1 pr-8">
          <span class="flex h-2 w-2 relative">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </span>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 mt-4">
        <span
          v-for="tag in item.tags"
          :key="tag"
          class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-500 border border-slate-700/50"
        >
          {{ tag }}
        </span>
      </div>
    </div>
  </div>
</template>
