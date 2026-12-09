/**
 * Props contract shared by every experience component. Experiences read
 * player / room / beat state themselves (usePlayerControls, useRoomExperience,
 * useBeat from '@/core/hooks'); themes only pass styling hints.
 */
export interface ExperienceProps {
  /** Main accent color (CSS color) to blend the experience into the theme. */
  accent?: string;
  /** Optional palette (CSS colors) for the theme; first is the dominant one. */
  palette?: string[];
  className?: string;
}

/** A person standing in the stage audience. */
export interface StageMember {
  name: string;
}

export interface StageViewProps extends ExperienceProps {
  /**
   * People currently in the room (the current user is always drawn in front,
   * entries with the same name as the current user are ignored). Omit it and
   * the crowd is made of generic glowing silhouettes.
   */
  members?: StageMember[];
}
