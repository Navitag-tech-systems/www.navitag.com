<script setup lang="ts">
import type { HitpayMethod, HitpayProviderId } from '~/composables/useHitpayCheckout'

/**
 * PH payment buttons (HitPay). One button per method enabled on the region;
 * the default slot appends extra buttons to the same grid (plan checkout adds
 * the PayPal card option there).
 */
const props = defineProps<{
  methods: HitpayMethod[]
  selected?: string
  loadingId?: string
  disabled?: boolean
  height?: 'h-14' | 'h-16'
}>()

const emit = defineEmits<{ select: [id: HitpayProviderId] }>()

const slots = useSlots()
const cols = computed(() => {
  const n = props.methods.length + (slots.default ? 1 : 0)
  if (n >= 5 || n === 3) return 'grid-cols-3'
  if (n === 4) return 'grid-cols-2 sm:grid-cols-4'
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
      class="flex flex-col items-center justify-center gap-1 rounded-xl border-2 bg-white transition disabled:opacity-40 disabled:cursor-not-allowed"
      :class="[
        height || 'h-16',
        selected === m.id || loadingId === m.id ? 'border-navitag-blue ring-2 ring-navitag-blue/15' : 'border-gray-200 hover:border-gray-300',
      ]"
      @click="emit('select', m.id)"
    >
      <i v-if="loadingId === m.id" class="fas fa-spinner fa-spin text-navitag-blue"></i>
      <img v-else-if="m.img" :src="m.img" :alt="m.label" class="max-w-full object-contain" :class="m.imgClass">
      <template v-else>
        <i class="fas text-xl text-gray-700" :class="m.icon"></i>
        <span class="text-[11px] font-semibold text-gray-700 leading-none">{{ m.label }}</span>
        <span v-if="m.hint" class="text-[10px] text-gray-400 leading-none">{{ m.hint }}</span>
      </template>
    </button>
    <slot />
  </div>
</template>
