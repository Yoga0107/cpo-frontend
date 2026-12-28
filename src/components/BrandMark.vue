<script setup>
defineProps({
  tone: { type: String, default: 'accent' },
  badgeTone: { type: String, default: 'dark' },
  compact: { type: Boolean, default: false },
})
</script>

<template>
  <div class="flex items-center gap-gutter-12">
    <div
      class="rounded flex items-center justify-center shrink-0"
      :class="[compact ? 'w-9 h-9' : 'w-10 h-10 shadow-sm', tone === 'accent' ? 'bg-brand-accent' : 'bg-brand-primary']"
      aria-hidden="true"
    >
      <svg :width="compact ? 20 : 22" :height="compact ? 20 : 22" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="11" width="4" height="10" rx="1" fill="white" />
        <rect x="10" y="6" width="4" height="15" rx="1" fill="white" />
        <rect x="17" y="3" width="4" height="18" rx="1" fill="white" fill-opacity="0.75" />
      </svg>
    </div>
    <div class="flex items-center gap-gutter-sm">
      <span
        class="font-headline text-title-lg tracking-tight"
        :class="badgeTone === 'dark' ? 'text-on-brand-primary' : 'text-brand-primary'"
      >CPO System</span>
      <span
        class="font-body text-label-sm px-gutter-sm py-gutter-xs rounded-full border"
        :class="
          badgeTone === 'dark'
            ? 'text-on-brand-primary bg-on-brand-primary/15 border-on-brand-primary/25'
            : 'text-brand-primary bg-bg-subtle border-border-default'
        "
      >Enterprise Portal</span>
    </div>
  </div>
</template>
