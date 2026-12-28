// AppStatGrid › ringkas tells the AppStat cards inside it to take their short one-row shape.
import type { ComputedRef, InjectionKey } from 'vue'

export const STAT_RINGKAS: InjectionKey<ComputedRef<boolean>> = Symbol('statRingkas')
