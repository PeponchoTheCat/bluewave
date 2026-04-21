<script setup>
import { Radio, Mic2, Heart, Library } from 'lucide-vue-next'

const navItems = [
  { id: 'radio', name: 'Live Radio', icon: Radio },
  { id: 'podcasts', name: 'Podcasts', icon: Mic2 },
  { id: 'favorites', name: 'Favorites', icon: Heart },
  { id: 'library', name: 'Library', icon: Library }
]

defineProps({
  activeId: {
    type: String,
    default: 'radio'
  }
})

defineEmits(['navigate'])
</script>

<template>
  <aside class="w-64 h-full bg-slate-950/50 backdrop-blur-xl border-r border-slate-800/50 flex flex-col p-6 space-y-8">
    <!-- Logo/Brand -->
    <div class="flex items-center space-x-3 px-2">
      <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
        <Radio class="text-white w-5 h-5" />
      </div>
      <span class="text-xl font-bold tracking-tight text-slate-100">Bluewave</span>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 space-y-2">
      <button
        v-for="item in navItems"
        :key="item.id"
        @click="$emit('navigate', item.id)"
        :class="[
          'w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group',
          activeId === item.id 
            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/10' 
            : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
        ]"
      >
        <component 
          :is="item.icon" 
          :class="['w-5 h-5', activeId === item.id ? 'text-white' : 'text-slate-400 group-hover:text-blue-400']" 
        />
        <span class="font-medium text-sm">{{ item.name }}</span>
      </button>
    </nav>

  </aside>
</template>
