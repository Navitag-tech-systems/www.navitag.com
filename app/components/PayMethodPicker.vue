<script setup lang="ts">
import type { PayMethod, PayMethodId } from '~/composables/usePayMethods'

/**
 * Checkout payment-method buttons: logos + a hint line. Used on
 * /plan-checkout, /shop/shipping and /shop/checkout for every region.
 */
const props = defineProps<{
  methods: PayMethod[]
  selected?: string
  loadingId?: string
  disabled?: boolean
  height?: 'h-14' | 'h-16'
}>()

const emit = defineEmits<{ select: [id: PayMethodId] }>()

const cols = computed(() => {
  const n = props.methods.length
  if (n === 3 || n >= 5) return 'grid-cols-3'
  if (n === 4) return 'grid-cols-2 sm:grid-cols-4'
  if (n === 1) return 'grid-cols-1'
  return 'grid-cols-2'
})
</script>

<template>
  <div class="grid gap-3" :class="cols">
    <button
      v-for="m in methods"
      :key="m.id"
      type="button"
      :disabled="disabled"
      :aria-label="`Pay with ${m.label}`"
      :aria-pressed="selected === m.id"
      class="flex flex-col items-center justify-center gap-1 px-2 rounded-xl border-2 bg-white transition disabled:opacity-40 disabled:cursor-not-allowed"
      :class="[
        height || 'h-16',
        selected === m.id || loadingId === m.id ? 'border-navitag-blue ring-2 ring-navitag-blue/15' : 'border-gray-200 hover:border-gray-300',
      ]"
      @click="emit('select', m.id)"
    >
      <i v-if="loadingId === m.id" class="fas fa-spinner fa-spin text-navitag-blue"></i>
      <template v-else>
        <span class="flex items-center justify-center gap-1.5">
          <img v-for="l in m.logos" :key="l.src" :src="l.src" :alt="l.alt" class="w-auto max-w-full object-contain" :class="l.class">
        </span>
        <span v-if="m.hint" class="text-[10px] text-gray-500 leading-none mt-0.5">{{ m.hint }}</span>
      </template>
    </button>
  </div>
</template>
