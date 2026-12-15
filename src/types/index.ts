import type { ResolvedVideoContext } from "@/lib/video-context/types";
import type { SceneIntentIR } from "@/lib/scene-intent/types";
import type { CookingRecipeIR, CookingStyle } from "@/lib/cooking/types";
import type { ProductionState } from "@/lib/production-state/types";

// ─── Plans ──────────────────────────────────────────────────────────────────

export type Plan = "free" | "pro" | "enterprise";

// ─── AI Provider ──────────────────────────────────────────────────────────────

export type AIProvider = "openai" | "gemini" | "claude";

/** Image quality tier — maps to different image models / cost. */
export type ImageQuality = "standard" | "pro";

/** Output aspect ratio for generated storyboard images. */
export type AspectRatio = "16:9" | "9:16" | "1:1";

// ─── Storyboard ─────────────────────────────────────────────────────────────

export type StoryboardStyle =
  | "realistic"
  | "anime"
  | "comic"
  | "watercolor"
  | "pencil_sketch"
  | "noir"
  | "cinematic"
  | "3d_render"
  | "pixel_art"
  // ─── Marketing-oriented looks ──────────────────────────────────────
  | "commercial"
  | "ugc"
  | "product_showcase"
  | "corporate_clean"
  | "custom";

// ─── Scene ──────────────────────────────────────────────────────────────────

export type CameraAngle =
  | "eye_level"
  | "low_angle"
  | "high_angle"
  | "birds_eye"
  | "dutch_angle"
  | "over_the_shoulder"
  | "pov"
  | "worms_eye";

export type ShotType =
  | "extreme_wide"
  | "wide"
  | "medium_wide"
  | "medium"
  | "medium_close_up"
  | "close_up"
  | "extreme_close_up"
  | "establishing"
  | "two_shot"
  | "insert"
  | "aerial";

export type SceneTransition =
  | "cut"
  | "fade"
  | "dissolve"
  | "wipe"
  | "zoom"
  | "match_cut"
  | "smash_cut";

export type Genre =
  | "action"
  | "comedy"
  | "drama"
  | "horror"
  | "romance"
  | "sci-fi"
  | "thriller"
  | "animation"
  | "documentary"
  // ─── Film / story genres (Context-Locked DNA expansion) ──────────────
  | "fantasy"
  | "historical" // cổ trang / period piece
  | "mythology" // thần thoại
  | "sitcom"
  | "mockumentary"
  | "music_video"
  | "kids"
  // ─── Advertising / marketing genres (for TVC & product ads) ─────────
  | "advertising"
  | "product_demo"
  | "brand_film"
  | "promo"
  | "unboxing"
  | "luxury" // luxury brand film
  // ─── Knowledge/topic content (from the topic library) ────────────────
  | "numerology"
  | "health"
  | "psychology" // tâm lý
  | "life_wisdom" // ngụ ngôn / đạo lý / đạo làm người
  | "education" // giáo dục
  | "finance"
  | "tech"
  // ─── Lifestyle / demonstration content ───────────────────────────────
  | "cooking"
  | "fitness"
  | "lifestyle"
  | "travel"
  | "nature" // thiên nhiên / natural history
  | "sports"
  | "other";

// ─── AI Engine ──────────────────────────────────────────────────────────────

/** How characters render on every board/keyframe.
 * - "auto": photoreal when the style is photographic (default behaviour);
 * - "photo": HARD photoreal lock — the real face from the reference photo,
 *   never a cartoon/illustration, even if the visual style says otherwise;
 * - "stylized": cartoon/art render by the chosen style — the reference photo
 *   guides the look only, the real-face lock is off. */
export type CharacterRenderMode = "auto" | "photo" | "stylized";

/** The audience outcome is independent from the topic and visual treatment. */
export type AudienceGoal =
  | "attention"
  | "retention"
  | "empathy"
  | "explain"
  | "reflection"
  | "trust"
  | "engagement"
  | "action";

/** Narrative container. This never decides the subject matter by itself. */
export type StoryFormat =
  | "auto"
  | "short_insight"
  | "micro_story"
  | "explainer"
  | "parable"
  | "observational"
  | "visual_poem"
  | "episodic";

/** How an idea is translated into visible events. */
export type VisualInterpretation =
  | "auto"
  | "literal"
  | "symbolic_metaphor"
  | "nature_analogy"
  | "parable_fable";

/** Character medium, kept separate from camera/style and the content topic. */
export type CharacterRepresentation =
  | "auto"
  | "uploaded_photoreal"
  | "generated_human"
  | "stick_figure"
  | "illustrated_2d"
  | "stylized_3d"
  | "anthropomorphic_animal"
  | "anthropomorphic_object"
  | "whiteboard_stick_figure"
  | "hand_drawn_doodle"
  | "flat_2d_cartoon"
  | "chibi_illustration"
  | "cinematic_cartoon"
  | "comic_book"
  | "layered_paper_cut"
  | "claymation"
  | "low_poly_3d"
  | "semi_realistic_3d"
  | "none";

/** Directing grammar. It describes how the camera observes the world. */
export type DirectingProfileId =
  | "auto"
  | "everyday_naturalism"
  | "observational_documentary"
  | "natural_history"
  | "poetic_nature"
  | "psychological_metaphor"
  | "anthropomorphic_fable"
  | "creator_ugc"
  | "cinematic_drama"
  | "premium_commercial"
  | "explainer_clarity"
  | "immersive_action"
  | "reaction_comedy"
  | "subjective_horror"
  | "soft_romance"
  | "interview_expert"
  | "product_commercial"
  | "luxury_commercial"
  | "technical_demo"
  | "broadcast_sports"
  | "cinematic_sports"
  | "rhythmic_music_video"
  | "animation_kids"
  // ─── Common shooting grammars usable across many genres ──────────────
  | "pov_first_person"
  | "overhead_flatlay"
  | "macro_detail"
  | "handheld_vlog"
  | "aerial_drone"
  | "static_locked";

/** User-selectable colour grade / film look applied to the whole video. */
export type ColorLookId =
  | "auto"
  | "natural"
  | "cinematic"
  | "warm_nostalgic"
  | "vintage_film"
  | "bw_classic"
  | "noir"
  | "vibrant_pop"
  | "pastel_soft"
  | "moody_dark"
  | "sunlit_golden"
  | "clean_commercial"
  | "neon_cyberpunk"
  | "custom";

export interface VoicePerformanceSettings {
  role?: "auto" | "narrator" | "presenter" | "expert" | "commentator" | "character";
  relative_pitch?: "auto" | "low" | "mid" | "high";
  pace?: "auto" | "slow" | "medium" | "fast";
  target_wpm?: number;
  energy?: "auto" | "restrained" | "balanced" | "energetic" | "explosive";
  variation?: "auto" | "steady" | "natural" | "expressive";
  articulation?: "auto" | "soft" | "clear" | "crisp" | "conversational";
  pause_style?: "auto" | "short" | "natural" | "dramatic";
  emphasis?: "auto" | "benefit" | "keywords" | "emotion" | "action" | "cta";
  pronunciation_guide?: string;
}

export interface StoryboardGenerationInput {
  story_idea: string;
  genre: Genre;
  style: StoryboardStyle;
  scene_count: number;
  /** Number of 10-second segments (Omni Flash clip = 10s) to chain into the final video. */
  segment_count?: number;
  /** Number of quick shots (beats) inside each 10s segment (3-5). */
  beats_per_segment?: number;
  /** Marketing goal/template for the script structure. */
  video_goal?: VideoGoal;
  /** Ordered creative-routing axes. Optional so every legacy payload remains valid. */
  audience_goal?: AudienceGoal;
  story_format?: StoryFormat;
  visual_interpretation?: VisualInterpretation;
  character_representation?: CharacterRepresentation;
  /** Ordered camera/directing palette selected in the UI. Each scene chooses
   * only the subset justified by its Scene Intent; this is not a shot recipe. */
  directing_profiles?: DirectingProfileId[];
  /** Legacy primary profile retained for stored projects and older clients. */
  directing_profile?: DirectingProfileId;
  /** User-selected colour grade / film look (empty/"auto" ⇒ AI derives by genre). */
  color_look?: ColorLookId;
  /** Free-text colour look when color_look === "custom". */
  color_look_custom?: string;
  /** Which model writes the SCRIPT (text). Images always stay on Gemini.
   * Defaults to the main provider. Switchable from the hidden admin panel. */
  script_provider?: AIProvider;
  /** How a pasted complete screenplay is handled. `preserve` keeps the user's
   * wording verbatim; `polish` runs one editorial pass that preserves every
   * story fact while strengthening the hook, action, subtext and dialogue. */
  script_treatment?: "preserve" | "polish";
  /** Menu-selected narration format for anonymous visual-story videos. Visible
   * characters keep role labels only and never speak; all audio speech is VO. */
  anonymous_narration?: boolean;
  /** Independent speech channels. Optional to preserve every legacy payload;
   * when omitted, anonymous_narration/force_dialogue retain their old meaning. */
  voice_over_enabled?: boolean;
  character_dialogue_enabled?: boolean;
  /** Role labels instead of personal given names, independent from visual
   * medium and from whether narrator/character speech is enabled. */
  anonymous_characters?: boolean;
  /** Concise narrator performance profile selected by the user. */
  narrator_voice_style?: string;
  /** Concise character-dialogue writing/performance profile. Legacy `tone`
   * remains supported and is used as the fallback. */
  character_dialogue_style?: string;
  /** Stable production-profile selections. Optional for legacy projects. */
  content_subtype?: string;
  /** Affiliate product-video authority. The app requires human approval before
   * generation; legacy and non-affiliate projects omit it entirely. */
  product_ir?: import("@/lib/product-ir").ProductIR;
  /** Product-ad shooting mode: who is on screen (product only / hands only /
   * people in an affiliate problem→solution story), the product category and
   * the product shot style. The chosen style is a hard camera contract.
   * Omitted for legacy projects and non-product genres. */
  product_shoot?: import("@/lib/product-shoot/contract").ProductShootSettings;
  /** Products, outfits and props attached to ANY genre (sitcom, drama, ads…),
   * each with an optional shop link and reference photos (photos travel in
   * product_images under the same name). Outfits are worn by a named character. */
  product_placements?: import("@/lib/product-placement").ProductPlacement[];
  /** "Bé cưng viral" family reel: the kid's age, family, filming look and
   * dialect. Adds an age-true script contract and always-on child safety. */
  cute_kids?: import("@/lib/kids/cute-kids").CuteKidsConfig;
  /** "Chuyện nhà": an educational family drama (couples / in-laws), 6–18 clips. */
  family_drama?: import("@/lib/family/family-drama").FamilyDramaConfig;
  /** "Chuyện công sở": an educational workplace-culture drama (managers / employees), 6–18 clips. */
  office_drama?: import("@/lib/workplace/office-drama").OfficeDramaConfig;
  /** "Lời xưa – Chuyện nay": one timeless saying told as a short modern story, 4–12 clips. */
  quote_story?: import("@/lib/quotes/quote-story").QuoteStoryConfig;
  /** "Câu chuyện sản phẩm": one real product told as an honest pain → solution → result affiliate story (2–8 clips). */
  product_story?: import("@/lib/product-story/product-story").ProductStoryConfig;
  /** Internal: the whole clip count of a long video written in parts (set by the server for part 1). */
  long_video_total?: number;
  affiliate_video_style?: import("@/lib/product-ir").AffiliateVideoStyle;
  affiliate_duration_seconds?: 15 | 20 | 30;
  affiliate_disclosure?: string;
  dialogue_style_id?: string;
  narrator_voice_style_id?: string;
  camera_profile_custom?: string;
  voice_performance?: VoicePerformanceSettings;
  /** Sound channels exposed when both speech channels are disabled. */
  music_enabled?: boolean;
  ambience_enabled?: boolean;
  foley_enabled?: boolean;
  /** Numerology (and topic) script tone: emotional/inspiring, sharp behavioral
   * analysis, or both blended. Defaults to "balanced". */
  numerology_style?: "inspirational" | "analytical" | "balanced";
  /** Numerology hook mode. "situation" (default): the hook is a real-life
   * situation with NO numbers — the number is revealed at beat 3 as the
   * explanation (reaches cold viewers). "number_callout": legacy hook that
   * names the number in line 1 (retargeting followers). */
  numerology_hook_mode?: "situation" | "number_callout";
  /** Cooking-only canonical data. It MUST be ignored unless genre === cooking. */
  cooking_recipe?: CookingRecipeIR;
  /** Cooking-only directing profile. It MUST be ignored unless genre === cooking. */
  cooking_style?: CookingStyle;
  /** Spoken-line language for every segment (ISO-ish name, e.g. "Vietnamese"). */
  dialogue_language?: string;
  /** Language for machine-facing production prose (camera, action, state,
   * environment and generation instructions). Defaults to English and stays
   * independent from dialogue/UI locale so exported prompts never code-switch. */
  production_prompt_language?: string;
  /** When true, every segment MUST carry a spoken line in dialogue_language. */
  force_dialogue?: boolean;
  reference_images?: string[];
  character_descriptions?: CharacterDescription[];
  character_images?: ImageReference[];
  product_images?: ImageReference[];
  /** Legacy shared upload field, routed strictly by genre: cooking => food
   * ingredients; every other genre => named auxiliary objects/components.
   * Non-cooking references must never be interpreted as food ingredients. */
  ingredient_images?: ImageReference[];
  background_images?: ImageReference[];
  /** Location source (Cách 1). "auto" (default): the app invents locations from
   * the story/context. "upload": the user uploads location SETS which the app
   * vision-analyzes, then stages each assigned 10s shot inside that real place. */
  location_mode?: "auto" | "upload";
  /** Per-scene location sets (only used when location_mode === "upload"). Each
   * set is ONE real place shown from a few angles, assigned to specific shots. */
  location_sets?: LocationSet[];
  /** Skip generating a character reference sheet (e.g. references already approved in the Image Studio). */
  skip_character_sheet?: boolean;
  tone?: string;
  setting?: string;
  custom_instructions?: string;
  /** Script text consumed by the technical shot/keyframe-planning stage. */
  source_script?: string;
  /** Internal provenance for source_script. Menu choice remains authoritative. */
  source_script_revision?: "user_verbatim" | "editorial_revision" | "generated_script";
  /**
   * Internal Stage-1.5 output: the neutral 10-layer context resolved from the
   * brief + approved script. Storyboard generation consumes this canonical IR
   * instead of independently re-inventing its own world for every field.
   */
  resolved_context?: ResolvedVideoContext;
  // ─── Product / TVC brief (drives a product-advertising script) ───────
  product_name?: string;
  /** Key selling points / USP, free text. */
  selling_points?: string;
  target_audience?: string;
  key_message?: string;
  call_to_action?: string;
  // ─── Story / film brief (drives a narrative script) ──────────────────
  main_character?: string;
  central_conflict?: string;
  image_quality?: ImageQuality;
  aspect_ratio?: AspectRatio;
  /** Thumbnail can use a different delivery format from the video itself. */
  thumbnail_aspect_ratio?: "16:9" | "9:16";
  /**
   * How many expression heads to add to each board's CHARACTER REFERENCE strip
   * (on top of the 3 identity angles). 0 = neutral identity only, let Veo act
   * the emotion from the prompt (recommended); 2-3 = include a small fixed set.
   */
  reference_expressions?: number;
  /** Character render mode for all generated images (see CharacterRenderMode). */
  character_render?: CharacterRenderMode;
}

/** Marketing video template that drives the script structure. */
export type VideoGoal =
  | "marketing_general"
  | "product_ad"
  | "storytelling"
  | "review"
  | "educational"
  // ─── Extra marketing templates ─────────────────────────────────────
  | "brand_story"
  | "social_short"
  | "testimonial"
  | "promo_sale"
  // ─── Knowledge/topic content (numerology, health, self-development) ──
  | "numerology"
  | "health"
  | "psychology"
  // ─── Documentary / factual ────────────────────────────────────────────
  | "documentary_story"
  // ─── Demonstration content (recipe / workout) ────────────────────────
  | "cooking"
  | "fitness";

/**
 * TẦNG 0 — LOCKED WORLD CONTEXT (Context-Locked Video DNA System).
 * "Open during design. Locked during generation." — before the video is
 * finalised the rules stay abstract; once the LLM locks this context from the
 * brief, EVERY entity in every scene (objects, architecture, clothing,
 * technology, language, food, behavior, sound, motifs) must belong to it.
 * Anything outside is an ontology violation unless listed as an intentional
 * exception (contrast / memory / dream / parody / product metaphor).
 */
export interface WorldContext {
  /** realistic / cinematic realistic / stylized / fantasy / sci-fi / historical / mythological / surreal / commercial / documentary / animation / hybrid */
  world_type: string;
  /** One of the 6 reality levels: documentary / cinematic / commercial / stylized / symbolic-surreal / fantasy-scifi-internal */
  reality_level: string;
  genre: string;
  /** Where this world lives (country/region/imaginary place). */
  geography: string;
  /** The culture that governs objects, food, behavior, text, rituals. */
  culture: string;
  /** Locked era: ancient / medieval / a specific decade / contemporary / near-future / far-future / timeless-mythic. */
  time_period: string;
  /** none / hand-craft / industrial / modern / near-future / far-future / magical. */
  technology_level: string;
  /** Social class / economic layer that props, home and wardrobe must match. */
  social_class: string;
  /** Locked environment category (home / office / street / forest / spaceship / temple ...). */
  environment_category: string;
  visual_style: string;
  audio_style: string;
  /** What text/scripts may appear on signs/labels ("Vietnamese only", "none/blurred"...). */
  allowed_language_text?: string;
  /** Entities FORBIDDEN in this world unless explicitly justified (wrong-era tech, foreign signage, off-culture props...). */
  forbidden_entities?: string[];
  /** Declared exceptions: intentional contrast, memory, dream, parody, product metaphor, narrative disruption. */
  intentional_exceptions?: string[];
}

export interface CharacterDescription {
  name: string;
  appearance: string;
  personality: string;
  role: string;
  /** True when this character is a child (đứa trẻ) — locked age bracket. */
  is_child?: boolean;
  /** User-entered real height. Kept structured so relative scale is stable. */
  height_cm?: number;
  /** User-selected silhouette; independent from face-image analysis. */
  body_type?: "slim" | "standard" | "stocky";
  /** Makeup chosen in the cast: story decides (auto), bare face, or natural makeup. */
  makeup?: "auto" | "none" | "natural";
}

export interface ImageReference {
  name: string;
  description?: string;
  images: string[]; // base64 encoded images
  /** Nano Flow: this is a declared reference whose real photo is attached in the
   * extension (so `images` may be empty here). Identity stays image-only. */
  isReference?: boolean;
}

/** Cách 1 — a per-scene location set: ONE real place shown from a few angles,
 * assigned to specific 10s shots. The app vision-analyzes the images and stages
 * each assigned shot inside that exact place so the script + scene actions match
 * the real setting (không còn "mù" như khi chỉ nạp ảnh ở extension). */
export interface LocationSet {
  /** Display name for this place (e.g. "Bếp", "Văn phòng"). */
  name: string;
  /** 3–5 base64 images — the SAME place from multiple angles. */
  images: string[];
  /** 1-based 10s shot numbers this place is assigned to. Empty ⇒ acts as the
   * fallback place for any shot not claimed by another set. */
  scene_indices: number[];
  /** Spatial description filled by vision analysis at generation time. */
  description?: string;
}

// ─── Character Lock ─────────────────────────────────────────────────────────

export interface CharacterLock {
  /** Stable technical identity. `name` remains the legacy display field. */
  character_id?: string;
  /** User-facing label; may change without changing character_id. */
  display_name?: string;
  name: string;
  /** Hard gender lock (veoflow-aligned). Must match the uploaded photo. */
  gender?: "male" | "female";
  /** True when this character is a child — age bracket locked, never adult. */
  is_child?: boolean;
  gender_age: string;
  build: string;
  skin_tone: string;
  /** Stable facial topology: forehead/temples/cheekbones/jaw/chin + asymmetry. */
  face_structure?: string;
  /** Forensic skin realism (pores, subsurface, no plastic/CGI) — anti-fake-face. */
  skin_texture?: string;
  /** Exact eye shape + iris colour + real catchlights. */
  eye_details?: string;
  /** Individual brow hairs, growth direction, density gradient and asymmetry. */
  eyebrow_details?: string;
  /** Individual upper/lower lashes, spacing, curvature and natural clumping. */
  eyelash_details?: string;
  /** Nose/cartilage/nostrils plus lip texture, hydration and visible teeth. */
  nose_lips_details?: string;
  hair: string;
  /** Hairline, parting, roots, density, strand texture, baby hairs/flyaways. */
  hair_details?: string;
  eyes: string;
  costume: string;
  /** Real materials of the outfit/props (leather grain, denim weave, worn metal). */
  wardrobe_materials?: string;
  signature_features: string;
  default_expression: string;
  render_style: string;
  /** One verbatim forensic-DNA line (with RGB hex) repeated in every keyframe. */
  dna?: string;
  /** TẦNG 9 (audio law): FULL locked voice profile, identical in every clip.
   * Language/accent come from the project context; timbre, natural F0 range,
   * rate, prosody and emotion are locked per character. */
  voice?: string;
}

/** Scene Bible style tokens — repeated VERBATIM in every keyframe/board. */
export interface SceneBible {
  /** e.g. "100mm macro lens, f/5.6" */
  lens: string;
  /** e.g. "softbox key 4500K + strip rim light 5500K" */
  lighting: string;
  /** e.g. "seamless gradient backdrop teal #40E0D0 to #008080" */
  backdrop: string;
  /** e.g. "neutral Rec.709 grade, photoreal premium commercial" */
  color_grade: string;
  /** Filmic realism fingerprint kept constant every clip, e.g. "clean digital
   * acquisition, minimal chromatic aberration, fine organic film grain". */
  film_grain?: string;
}

// ─── Scene Breakdown (legacy single-frame type) ─────────────────────────────

export interface SceneBreakdown {
  scene_number: number;
  title: string;
  description: string;
  visual_prompt: string;
  dialogue: string | null;
  action_notes: string | null;
  camera_code: string;
  camera_movement: string;
  camera_angle: CameraAngle;
  shot_type: ShotType;
  mood: string;
  lighting: string;
  location: string;
  characters: string[];
  duration_seconds: number;
  transition: SceneTransition;
  continuity_notes: string;
}

// ─── Video Segment (10s clip unit for Omni Flash / Veo) ─────────────────────

/** Marketing role of a segment in the Hook→Problem→Solution→CTA arc. */
export type MarketingRole = "hook" | "problem" | "solution" | "body" | "cta";

/** A single action beat inside a 10s segment (3-5 per segment). */
export interface ShotBeat {
  beat: string; // short action description
  camera: string; // camera note, e.g. [CLOSE] slow push-in
  /** Structured shot size of this framing (the camera rule reads this first). */
  shot_size?: "ECU" | "CU" | "MS" | "WS";
  /** Structured camera move INTO this framing. */
  move?: "hold" | "push_in" | "pull_back" | "pan" | "track" | "tilt";
}

/**
 * One spoken turn inside a 10s clip (TẦNG 9 turn-taking). Multiple lines let a
 * short back-and-forth (Chồng → Vợ → Con) fit in ONE clip instead of wasting a
 * whole clip per short line — as long as they DON'T overlap and fit the seconds.
 */
export interface DialogueTurn {
  /** Exact character_locks name of who speaks this turn. "" = voiceover. */
  speaker: string;
  /** Camera relationship of the voice. Named off-screen speakers remain bound
   * to their own voice without being forced into characters_in_scene. */
  delivery?: "on_screen" | "off_screen" | "voiceover";
  /** 1-based storyboard beat that visibly contains an on-screen speaker.
   * Omit for off-screen/voiceover delivery. */
  camera_beat?: number;
  /** The spoken line (verbatim, in the dialogue language). */
  text: string;
  /** When this turn starts within the clip (seconds, 0-10). */
  start_s?: number;
  /** When this turn ends within the clip (seconds, 0-10). */
  end_s?: number;
}

/**
 * Compact physical map for a clip. It separates static scene geometry from
 * action so doors, thresholds, railings, paths, people, and the camera cannot
 * be placed in mutually impossible positions.
 */
export interface SpatialLayout {
  /** Ordered connected zones, from one side of the scene to the other. */
  zone_order: string;
  /** Walls/openings/perimeter barriers and the locations they may not leave. */
  fixed_architecture: string;
  /** Exact zone + anchor distance + facing for every visible character. */
  character_placement: string;
  /** The connected floor route that must remain physically unobstructed. */
  walkable_path: string;
  /** A real supported camera position and valid line of sight. */
  camera_zone: string;
  /** Optional kinematic law for moving architecture such as a revolving door. */
  mechanism_motion?: string;
}

/** How the edit from the previous clip enters this clip. Physical state is
 * inherited only by `continuous`; every other mode preserves only the anchors
 * explicitly listed in `preserve`. */
export type SegmentTransitionMode =
  | "opening"
  | "continuous"
  | "scene_cut"
  | "location_cut"
  | "time_jump"
  | "parallel_intercut"
  | "match_cut"
  | "montage"
  | "flashback"
  | "dream"
  | "symbolic";

export interface SegmentTransitionContract {
  mode: SegmentTransitionMode;
  /** Project-local ids from context_ir.layers.environment.locations. */
  from_location_id?: string;
  to_location_id: string;
  /** e.g. "same moment", "later that evening", "simultaneous phone call". */
  time_relation: string;
  /** State dimensions intentionally carried across the edit. */
  preserve: string[];
  /** State dimensions intentionally reset by the edit. */
  reset: string[];
  /** Short story-grounded justification; never generic "continues". */
  reason: string;
}

/** Compact state ledger for hero/interacted entities only. It is deliberately
 * bounded by RealityProfile.salience_policy (3-6 entities), not a transcript of
 * every background object. */
export interface SegmentEntityState {
  entity_id: string;
  state: string;
  position: string;
  holder?: string | null;
  /** Facing/rotation such as face-up, face-down, upright or tilted. */
  orientation?: string | null;
  traces?: string[];
}

export interface SegmentStateChange {
  entity_id: string;
  /** Structured: the hand that performs this change ("none" for a passive process). */
  hand?: "left_hand" | "right_hand" | "both_hands" | "none";
  /** Structured: stable ids of every entity a hand touches in this change. */
  touches?: string[];
  /** Intrinsic physical condition before/after (temperature, fullness,
   * integrity, open/closed…). Never encode location, contact or possession. */
  from: string;
  action: string;
  to: string;
  caused_by: string;
  /** Relational dimensions for movement and possession. */
  from_position?: string;
  to_position?: string;
  from_holder?: string | null;
  to_holder?: string | null;
  from_orientation?: string | null;
  to_orientation?: string | null;
  trace?: string;
}

export interface SegmentStateLedger {
  start: SegmentEntityState[];
  changes: SegmentStateChange[];
  end: SegmentEntityState[];
}

/**
 * One ~10s segment = exactly one Omni Flash / Veo image-to-video generation.
 * A segment may physically continue the previous clip or enter through an
 * explicit editorial transition. `transition_in` is the authority.
 */
export interface VideoSegment {
  segment_number: number;
  duration_seconds: number; // ~10
  title: string;
  marketing_role: MarketingRole;
  /** Detailed per-clip creative contract: why it exists and what must change. */
  scene_intent?: SceneIntentIR;
  beats: ShotBeat[]; // 3-5 beats within the 10s
  /** Prompt used to generate this segment's start (first) frame image. */
  first_frame_prompt: string;
  /** Untimed ordered image-to-video action; dialogue_lines owns all timecodes. */
  motion_prompt: string;
  dialogue: string | null;
  /** The acting of this clip per visible character (reaction, eyes, changing
   * expression, hand business, listener response). */
  performance?: string;
  /** Exact character_locks name of who speaks this segment's line (used for the
   * single-line case, and as the first turn of a multi-turn clip). Empty/
   * undefined = voiceover or no on-screen speaker. */
  speaker?: string | null;
  /**
   * TẦNG 9 turn-taking: up to 3 SEQUENTIAL (non-overlapping) spoken turns that
   * fit inside this 10s clip, so a short exchange isn't wasted across clips.
   * When present with 2+ entries, this is the source of truth for dialogue;
   * `dialogue`/`speaker` mirror the first turn for backward compatibility.
   */
  dialogue_lines?: DialogueTurn[];
  /** Environment archetype id from src/lib/environment (or "custom"). Locks
   * this segment's world to a physically-grounded spec (materials, Kelvin+Lux
   * light, atmosphere) so the setting renders real, not CGI. */
  environment_ref?: string | null;
  /** Project-local location id from context_ir, independent of library archetypes. */
  location_id?: string;
  /** Schema 4.0 per-boundary continuity selector. Kept equal to
   * transition_in.mode; transition_in remains the detailed authority. */
  continuity_mode?: SegmentTransitionMode;
  /** Explicit edit contract from the previous clip into this one. */
  transition_in?: SegmentTransitionContract;
  /** Start → caused changes → end for the 3-6 hero/interacted entities. */
  state_ledger?: SegmentStateLedger;
  /** Spatial topology contract. Required by the prompt for multi-zone,
   * doorway, balcony, stair, edge, barrier, or counter-divider scenes; older
   * projects are repaired deterministically by the prompt compiler. */
  spatial_layout?: SpatialLayout;
  /** EXACT character_locks names of everyone VISIBLE in this segment. Drives
   * which reference photos are attached and who may appear on screen — the
   * cast-sync mechanism for multi-character scenes. */
  characters_in_scene?: string[];
  /** MOTIVATED WARDROBE CHANGE: when a story action physically changes a
   * character's look (shower → home clothes, getting dressed, soaked by rain),
   * this lists the character's CURRENT outfit/hair for THIS segment — it
   * overrides the base character_lock costume in every prompt built for the
   * segment. Declared on the first changed segment and every one after. */
  wardrobe_state?: {
    character: string;
    outfit: string;
    outfit_materials?: string;
    hair?: string;
  }[];
  /** Legacy human-readable end-state note; structured authority is state_ledger. */
  continuity_note: string;
  /** Filled by the image pipeline — the generated start frame. */
  first_frame_url?: string | null;
  /** Clean single keyframe (veoflow-format first-frame) to feed Veo image-to-video. */
  keyframe_url?: string | null;
  /** Full ready-to-paste Veo prompt (ref-lock + motion + dialogue + negative). */
  full_prompt?: string;
}

export interface MarketingStructure {
  hook: string;
  problem: string;
  solution: string;
  cta: string;
}

/** Ready-to-post platform captions generated WITH the video (same story, same
 * hook), each tuned to its platform's culture + SEO hashtag conventions. */
export interface SocialPosts {
  /** TikTok: 1-2 punchy lines + emoji, comment-bait, 4-6 SEO hashtags. */
  tiktok: { caption: string; hashtags: string[] };
  /** YouTube Shorts: clickable title + 1-2 line description, #Shorts included. */
  youtube_shorts: { title: string; description: string; hashtags: string[] };
  /** Facebook Reels: warm, shareable caption (can be slightly longer), 3-5 hashtags. */
  facebook_reel: { caption: string; hashtags: string[] };
}

export interface StoryboardGenerationOutput {
  /** Additive storyboard contract. Older saved projects may omit it. */
  schema_version?: "4.0";
  /** Cost-control proof that the current exact storyboard already passed the
   * paid semantic critic. Free deterministic gates still rerun on every export. */
  validation_cache?: {
    version: "1.0";
    fingerprint: string;
    validated_at: string;
  };
  /** Additive canonical production state; legacy fields remain unchanged. */
  production_state?: ProductionState;
  title: string;
  synopsis: string;
  total_duration_seconds: number;
  mood_tags: string[];
  /** TẦNG 0 — the LOCKED world context every scene must obey (Context-Locked DNA). */
  world_context?: WorldContext;
  /** Canonical 10-layer project context. Derived once, never regenerated per clip. */
  context_ir?: ResolvedVideoContext;
  /** Platform-native captions + SEO hashtags for TikTok / YT Shorts / FB Reels. */
  social_posts?: SocialPosts;
  /** 2-6 word UPPERCASE smash-hook printed HUGE on the 9:16 thumbnail
   * (e.g. "MẤT WIFI = MẤT VỢ?!"). Written with the script, in dialogue language. */
  thumbnail_title?: string;
  marketing_structure: MarketingStructure;
  character_locks: CharacterLock[];
  /** Style fingerprint (lens/lighting/backdrop/grade) reused VERBATIM everywhere. */
  scene_bible?: SceneBible;
  /** One structured blueprint per location (any kind of place): fixed elements
   * with their master-view zone, anchor, master view and light. The world key,
   * set map and fixed-set locks are compiled from it. Additive; older projects
   * omit it and get a blueprint derived from their setting prose. */
  location_blueprints?: import("@/lib/continuity/types").LocationBlueprint[];
  /** Verbatim forensic DNA of the hero product (with RGB hex), if any. */
  product_dna?: string;
  segments: VideoSegment[];
  style_guide: StyleGuide;
}

export interface StyleGuide {
  color_palette: string[];
  art_direction: string;
  visual_references: string;
  consistency_notes: string;
}

// ─── Image Pipeline ─────────────────────────────────────────────────────────

export interface PlanLimits {
  max_scenes_per_storyboard: number;
  image_resolution: "1024x1024" | "1792x1024";
  export_formats: string[];
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: {
    max_scenes_per_storyboard: 8,
    image_resolution: "1024x1024",
    export_formats: ["pdf"],
  },
  pro: {
    max_scenes_per_storyboard: 50,
    image_resolution: "1792x1024",
    export_formats: ["pdf", "zip"],
  },
  enterprise: {
    max_scenes_per_storyboard: 100,
    image_resolution: "1792x1024",
    export_formats: ["pdf", "zip"],
  },
};

// ─── Server Action Results ──────────────────────────────────────────────────

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; code?: string };

// ─── Video → Storyboard (reverse-engineer a reference video) ────────────────

export interface VideoAnalysisScene {
  index: number;
  durationSec: number;
  shot: string;
  cameraMotion: string;
  action: string;
  productNote: string;
  /** English prompt to recreate a similar scene with Veo / Omni Flash. */
  generationPrompt: string;
  /** "cut" = a new shot, "continuous" = seamless continuation of the previous shot. */
  continuity: "cut" | "continuous";
  /** Spoken line during this scene, transcribed verbatim ("" if none). */
  dialogue: string;
  /** Speaking tone / emotion ("" if no speech). */
  dialogueTone: string;
  /** For continuous scenes: short English prompt to type into Veo "Extend". */
  extendPrompt: string;
}

export interface VideoAnalysisOutput {
  title: string;
  summary: string;
  product: string;
  totalScenes: number;
  scenes: VideoAnalysisScene[];
}
