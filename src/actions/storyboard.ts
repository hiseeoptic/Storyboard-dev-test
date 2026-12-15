"use server";

import {
  analyzeVideoContext,
  critiqueStoryboard,
  generateScript,
  generateStoryboardBreakdown,
  repairStoryboardSegments,
  rewriteStoryboardSegment,
} from "@/services/ai-engine";
import {
  generateSegmentFrame,
  generateKeyframe,
  generateMasterBoard,
  generateThumbnail,
} from "@/services/image-pipeline";
import { analyzeReferenceImages, analyzeLocationSets } from "@/services/image-analyzer";
import { generateCompactCookingScenePlan } from "@/services/cooking-planner";
import { compileCookingStoryboard } from "@/lib/cooking";
import { colorLookDirective } from "@/lib/color-look";
import {
  isAiBillingError,
  shouldAbortAiPipeline,
} from "@/lib/ai/retry-policy";
import { approvedScriptFromStoryIdea } from "@/lib/storyboard/source-script";
import {
  buildSpeechManifestContract,
  enforceAnonymousNarrationContract,
} from "@/lib/storyboard/anonymous-narration";
import {
  resolveSpatialLayout,
  renderSpatialTopologyBoardHint,
  renderSpatialTopologyLock,
} from "@/lib/spatial-topology";
import {
  renderCreativeVisualDirective,
  resolveCreativeRoute,
  resolveInputProductShoot,
  characterWorldStylePrompt,
  isStylizedCharacterRepresentation,
} from "@/lib/creative-routing";
import { enforceProductShootContract, productShootSubject } from "@/lib/product-shoot/storyboard";
import { enforceProductPlacements, outfitCostume, placementItems } from "@/lib/product-placement";
import { cuteKidsVoice, isAdultKinName, labelCuteKidsPosts, normalizeCuteKids, resolveKidLock } from "@/lib/kids/cute-kids";
import { withLibraryLesson } from "@/lib/kids/parenting-lessons";
import { withLibraryScene } from "@/lib/kids/whiny/whiny-scenes";
import { castHasChild, childSafeDeep } from "@/lib/kids/child-safe-wording";
import {
  REFERENCE_CHARACTER_ANTI_PLASTIC,
  REFERENCE_CHARACTER_APPEARANCE_LOCK,
  stripUploadedCharacterAppearance,
} from "@/lib/character-realism";
import {
  dialogueClockErrors,
  ensureDialogueClock,
  enforceSingleDialogueClock,
} from "@/lib/timeline-contract";
import { normalizeProductionContracts } from "@/lib/storyboard/production-normalizer";
import { ledgerPropNames, normalizeBreakdownBlueprints } from "@/lib/continuity/blueprint";
import { labelFamilyDramaPosts, normalizeFamilyDrama, withLibraryFamilyLesson } from "@/lib/family/family-drama";
import { labelOfficeDramaPosts, normalizeOfficeDrama, withLibraryOfficeLesson } from "@/lib/workplace/office-drama";
import { labelQuoteStoryPosts, normalizeQuoteStory, withLibraryQuote } from "@/lib/quotes/quote-story";
import { labelProductStoryPosts, normalizeProductStory } from "@/lib/product-story/product-story";
import {
  LONG_FIRST_PART,
  longVideoFindings,
  longVideoTotal,
  mergeLongVideoPart,
  nextLongVideoRange,
  stubSegments,
} from "@/lib/storyboard/long-video";
import { normalizeBeatCameraFields } from "@/lib/continuity/camera";
import {
  bindOnScreenSpeakersToCameraBeats,
  normalizeSegmentAudioAuthority,
} from "@/lib/storyboard/audio-authority";
import {
  buildVideoPromptText,
  buildSegmentVeoPrompt,
  buildVeoJson,
  genreAmbientAudio,
  isPhotoStyle,
  type RefDescriptor,
} from "@/prompts";
import { buildNanoFlowManifest } from "@/lib/nano-flow/manifest";
import {
  compactGenreStoryboardDirective,
  lockGenreProductionProfile,
} from "@/lib/genre-production-profiles";
import {
  buildStoryboardPromptPackage,
  validateStoryboardPromptPackage,
} from "@/lib/storyboard/prompt-package";
import {
  buildReport,
  formatSemanticReport,
  hasCurrentValidationCache,
  runStoryboardRepairLoop,
  stampValidationCache,
  validateResolvedVideoContext,
  validateExportReadiness,
  validateStoryboardInput,
  validateStoryboardSemantics,
  type SemanticValidationReport,
  type StoryboardRepairStatus,
} from "@/lib/validation";
import type {
  ActionResult,
  AIProvider,
  AspectRatio,
  CharacterLock,
  ImageQuality,
  SceneBible,
  StoryboardGenerationInput,
  StoryboardGenerationOutput,
  VideoSegment,
} from "@/types";

export interface StoryboardResult {
  breakdown: StoryboardGenerationOutput;
  characterRefSheetUrl: string | null;
  storyboardPosterUrl: string | null;
  /** Viral 9:16 cover image (funny key-art) — generated on demand. */
  thumbnailUrl?: string | null;
  videoPrompt: string;
  warnings: string[];
}

/** Vision-derived descriptions, carried between calls. */
export interface StoryboardAnalysis {
  characterDescriptions: Record<string, string>;
  productDescriptions: Record<string, string>;
  ingredientDescriptions: Record<string, string>;
  backgroundDescription: string;
  /** Cách 1 — per-set location description keyed by set name (upload mode). */
  locationSetDescriptions?: Record<string, string>;
}

/** Phase-1 output: script + ready-to-paste prompts, NO images (small payload). */
export interface StoryboardPlan {
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  videoPrompt: string;
  warnings: string[];
  /** Long video written in parts: the whole clip count (the browser extends until reached). */
  long_video_total?: number;
}

// Vercel stops this Server Action at 300s. Keep a safety margin for local JSON
// validation, prompt assembly and returning the result to the browser.
// Vercel hard-stops the Server Action at 300s (maxDuration). Keep ~30s margin
// for local JSON validation, prompt assembly and returning the result. Raised
// from 230s so richer storyboards (3-5 characters → much larger character_locks
// + spatial_layout) have room to finish before the safety cut-off.
const PLAN_GENERATION_BUDGET_MS = 270_000;
const MIN_PROVIDER_FALLBACK_BUDGET_MS = 20_000;

/** Remove eyewear mentions from a description (used when a real face photo
 * is the source of truth, so invented "glasses" can't override it). */
function stripEyewear(text: string): string {
  return text
    .replace(
      /,?\s*(?:wearing|with)?\s*(?:black|dark|thin|thick|round|square|rectangular|metal|wire|rimless|horn-?rimmed|clear|stylish|modern)?\s*(?:eye)?glasses\b/gi,
      ""
    )
    .replace(/,?\s*spectacles\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,])/g, "$1")
    .replace(/(^[.,\s]+|[,\s]+$)/g, "")
    .trim();
}

/**
 * Removes RGB hex colour codes (e.g. "#C8956A") from text. Used when the user
 * has uploaded reference images — the photo is the source of truth for colour,
 * so the invented hex codes in the script only add noise and risk contradicting
 * the photo. Leaves the surrounding colour words (e.g. "warm tan skin") intact.
 */
function stripHexCodes(text: string): string {
  return text
    .replace(/\s*\(#[0-9A-Fa-f]{6}\)/g, "") // "(#C8956A)"
    .replace(/\s*#[0-9A-Fa-f]{6}\b/g, "") // bare "#C8956A"
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .trim();
}

/**
 * Neutralises wording that Veo/Flow flags as "harmful content" — namely
 * language that reads like replicating a REAL person's identity from a photo
 * (deepfake vector). The attached reference image still carries the likeness;
 * we just stop the TEXT from demanding "keep the exact same real face/identity".
 */
/**
 * A cast with a child: rewrite the body / kiss / nudity wording that video
 * models refuse next to a child ("lips pouting", "arms around her waist",
 * "forearm under her thighs", "nude lip"), across the whole breakdown so the
 * editor, the Veo prompts and the keyframes all carry the same safe text.
 */
function enforceChildSafeWording(input: StoryboardGenerationInput, breakdown: StoryboardGenerationOutput): void {
  if (!castHasChild(breakdown.character_locks, input.cute_kids)) return;
  Object.assign(breakdown, childSafeDeep(breakdown));
}

/**
 * Cute-kids reel: the writer locks every voice with "restrained prosody"; the
 * star kid gets a lively nũng nịu delivery and the adults warm, expressive
 * voices instead (a baby keeps its babbling voice).
 */
function enforceCuteKidsVoices(input: StoryboardGenerationInput, breakdown: StoryboardGenerationOutput): void {
  const kids = normalizeCuteKids(input.cute_kids);
  if (!kids) return;
  const locks = breakdown.character_locks ?? [];
  const star = resolveKidLock(locks, kids.kidName);
  for (const lock of locks) {
    if (!lock.voice) continue;
    if (lock === star) lock.voice = cuteKidsVoice(lock.voice, { isKid: true, traits: kids.traits, kidAge: kids.kidAge });
    else if (lock.is_child !== true || isAdultKinName(lock.name)) lock.voice = cuteKidsVoice(lock.voice, { isKid: false });
  }
}

function makeVeoSafe(text: string): string {
  return text
    .replace(
      /STRICTLY FOLLOW (THE )?(ATTACHED )?REFERENCE IMAGES\s*[–\-.,:;]*\s*/gi,
      "Keep the character's appearance consistent. "
    )
    .replace(
      /the exact (man|woman|person|boy|girl)\s+shown in the attached portrait photo\s*\(keep their real face,?\s*hair and look\)/gi,
      "the main character"
    )
    .replace(/\bsame person,?\s*same face\s*\/?\s*identity\b/gi, "the same character")
    .replace(/\bkeep(ing)? the SAME person\b/gi, "keep the same character")
    // "the SAME young woman / same older man / the same individual" → character
    .replace(/\bthe SAME\s+(young\s+|older\s+|old\s+|middle-aged\s+)?(woman|man|girl|boy|lady|guy|individual|person|female|male)\b/gi, "the same character")
    .replace(/\bthe SAME person\b/gi, "the same character")
    // "with her/his exact face", "her exact face", "exact face" → consistent face
    .replace(/\bwith (her|his|their)\s+exact\s+face\b/gi, "with a consistent face")
    .replace(/\b(her|his|their)\s+exact\s+face\b/gi, "a consistent face")
    .replace(/\bexact\s+face\b/gi, "face")
    // real-person / recognisability / reference-copy triggers
    .replace(/\bmatching the attached reference images?(?:\(s\))?/gi, "consistent with the reference")
    .replace(/\bthese real subjects\b/gi, "these characters")
    .replace(/\breal subjects\b/gi, "characters")
    .replace(/\b(clearly\s+)?recognizable\b/gi, "consistent")
    .replace(/\b(clearly\s+)?recognisable\b/gi, "consistent")
    .replace(/\b(do not|don'?t|never)\s+invent a different (face|person|individual)\b/gi, "keep the character consistent")
    .replace(/\bkeep (his|her|their) real face\b/gi, "keep their appearance consistent")
    .replace(/\bsame face\s*\/?\s*identity\b/gi, "a consistent appearance")
    .replace(/\bkeep their real face,?\s*hair and look\b/gi, "keep their appearance consistent")
    .replace(/\b(do not|don'?t|never)\s+change the face\b/gi, "keep the character's appearance consistent")
    .replace(/\breal face\b/gi, "face")
    .replace(/\bface\s*\/\s*identity\b/gi, "appearance")
    .replace(/\breal person\b/gi, "character")
    // Scrub celebrity / public-figure references — these make Veo/Flow reject
    // the clip as a real-person likeness.
    .replace(
      /\b(resembl\w+|looks?\s+like|similar\s+to|reminiscent\s+of|in the style of)\s+[^.,;]*\b(celebrit\w+|famous|public figure|star|idol|actor|actress|singer|influencer)\b[^.,;]*/gi,
      "an ordinary everyday appearance"
    )
    .replace(/\b(a\s+)?(celebrity|public figure|famous person|movie star|pop star|k-?pop idol|superstar)\b/gi, "an ordinary person")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .trim();
}

/**
 * Builds ONE clean, concise character line for the Veo prompt from the
 * structured lock fields. Avoids the bloat that confused the model: duplicated
 * field nouns ("skin warm tan skin"), the truncated vision "From reference: …"
 * fragment, and the verbose "Additional: ABSOLUTE source of truth …" text.
 */
function buildCleanCharLine(lock?: CharacterLock): string {
  if (!lock) return "";
  // Keep only the human-written signature, not the appended vision/force text.
  const sig = ((lock.signature_features || "").split(/\.\s*(?:from reference|additional)\b/i)[0] ?? "").trim();
  const attrs = [lock.gender_age, lock.build, lock.skin_tone, lock.hair, lock.eyes]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(", ");
  const head = [lock.name, attrs, lock.costume ? `wearing ${lock.costume}` : ""]
    .filter(Boolean)
    .join(", ");
  // Forensic realism locks (ported from veoflow-web): fold real skin texture,
  // eye detail and true wardrobe materials into the description so faces read
  // human (not CGI) and objects (leather, denim, metal) read real in every clip.
  const realism = [
    lock.face_structure,
    lock.skin_texture,
    lock.eye_details,
    lock.eyebrow_details,
    lock.eyelash_details,
    lock.nose_lips_details,
    lock.hair_details,
    lock.wardrobe_materials,
  ]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(". ");
  const base = sig ? `${head}. ${sig}` : head;
  return realism ? `${base}. ${realism}` : base;
}

function uploadedCharacterNameSet(input: StoryboardGenerationInput): Set<string> {
  return new Set(
    (input.character_images ?? [])
      // A character counts as image-referenced when it carries actual bytes OR
      // when it is a Nano Flow declared reference (real photo attached later in
      // the extension). Both keep the identity image-only in the prompt.
      .filter((entry) => (entry.images?.length ?? 0) > 0 || entry.isReference === true)
      .map((entry) => entry.name.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Enforce the image-only contract after every model/editor boundary. Prompt
 * instructions reduce drift, but old JSON and rewrite responses can still put
 * face/skin/hair/wardrobe prose into scene fields. Those fields are consumed
 * directly by Veo, so sanitize them before any prompt or JSON export is built.
 */
function sanitizeUploadedCharacterSceneText(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput
): void {
  const referenceNames = [...uploadedCharacterNameSet(input)];
  if (referenceNames.length === 0) return;

  const clean = (value?: string | null): string | undefined =>
    value == null ? value ?? undefined : stripUploadedCharacterAppearance(value, referenceNames);
  const cleanContinuousTake = (value?: string | null): string | undefined => {
    if (value == null) return value ?? undefined;
    return stripUploadedCharacterAppearance(value, referenceNames)
      .replace(/\b(?:then\s+)?hard\s+cuts?\s+to\b/gi, "then smoothly reframes to")
      .replace(/\b(?:then\s+)?cuts?\s+to\b/gi, "then smoothly reframes to")
      .replace(/\bjump\s+cuts?\b/gi, "smooth continuous reframe");
  };
  const cleanUnknown = (value: unknown): unknown => {
    if (typeof value === "string") return stripUploadedCharacterAppearance(value, referenceNames);
    if (Array.isArray(value)) return value.map(cleanUnknown);
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) out[key] = cleanUnknown(item);
      return out;
    }
    return value;
  };

  for (const segment of breakdown.segments) {
    segment.title = clean(segment.title) ?? segment.title;
    segment.first_frame_prompt = clean(segment.first_frame_prompt) ?? segment.first_frame_prompt;
    segment.motion_prompt = cleanContinuousTake(segment.motion_prompt) ?? segment.motion_prompt;
    segment.continuity_note = clean(segment.continuity_note) ?? segment.continuity_note;
    segment.beats = (segment.beats ?? []).map((beat) => ({
      ...beat,
      beat: clean(beat.beat) ?? beat.beat,
      camera: cleanContinuousTake(beat.camera) ?? beat.camera,
    }));
    // The uploaded image owns identity/body/hair, not clothing. Keep a
    // story-motivated wardrobe_state so a declared outfit change can remain
    // consistent in every downstream board and video prompt, but discard a
    // model-written hairstyle override for the referenced identity.
    segment.wardrobe_state = segment.wardrobe_state?.map((state) =>
      referenceNames.includes(state.character.trim().toLowerCase())
        ? { ...state, hair: undefined }
        : state
    );
    if (segment.scene_intent) {
      segment.scene_intent = cleanUnknown(segment.scene_intent) as typeof segment.scene_intent;
    }
    if (segment.transition_in) {
      segment.transition_in = cleanUnknown(segment.transition_in) as typeof segment.transition_in;
    }
    if (segment.state_ledger) {
      segment.state_ledger = cleanUnknown(segment.state_ledger) as typeof segment.state_ledger;
    }
  }
}

function sanitizeUploadedCharacterContext(
  input: StoryboardGenerationInput,
  context: NonNullable<StoryboardGenerationInput["resolved_context"]>
): NonNullable<StoryboardGenerationInput["resolved_context"]> {
  if (uploadedCharacterNameSet(input).size === 0) return context;
  return {
    ...context,
    layers: {
      ...context.layers,
      character: {
        ...context.layers.character,
        identity_rules: [
          "Uploaded named character images are the only identity/anatomy source; do not serialize or paraphrase face, skin, hair, eyebrows, eyelashes, body or age. Wardrobe is a separate story-owned lock: declare one concrete context-appropriate outfit and never copy clothing from the reference image.",
        ],
      },
    },
  };
}

function characterLineForPrompt(
  lock: CharacterLock,
  referenceNames: Set<string>
): string {
  if (!referenceNames.has(lock.name.trim().toLowerCase())) {
    return buildCleanCharLine(lock);
  }
  // Direction B: the uploaded image is the identity/face/hair authority, but the
  // WARDROBE is the story-generated context outfit (never the image's clothing).
  // Surface that outfit here so the flat Veo prompt AND the manifest video
  // prompt dress the character the same way the structured Veo JSON does —
  // otherwise the reference character had no outfit anywhere on this path and
  // every shot invented new clothes (wardrobe drift).
  const outfit = [lock.costume, lock.wardrobe_materials]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(", ");
  const outfitClause = outfit
    ? ` Wearing the story-locked outfit: ${outfit} — chosen for this scene, kept identical across clips, never copied from the reference image.`
    : "";
  return `${lock.name}. ${REFERENCE_CHARACTER_APPEARANCE_LOCK}${outfitClause} Avoid only: ${REFERENCE_CHARACTER_ANTI_PLASTIC}.`;
}

import { defaultVoiceFor, findLawViolations } from "@/lib/laws";

/** Subject line for cooking clips whose cast is explicitly empty (hands-only):
 * the uploaded character exists in the project but appears ONLY in the final
 * eating-payoff clip, so every other clip must never describe a person. */
const COOKING_HANDS_ONLY_SUBJECT =
  "the food is the hero; show only the cook's physically necessary working hands when the recipe action requires contact, with no face or invented presenter";

// CAST-SYNC: resolve a segment's characters_in_scene to their locks (in the
// listed order). Empty/missing list or unmatched names always stays empty;
// callers must never invent a main character from the project lock list.
// MOTIVATED WARDROBE CHANGE: when the segment declares a wardrobe_state for a
// character (shower → home clothes, etc.), return a CLONE of the lock with the
// current outfit/hair — so every prompt, keyframe and board built for this
// segment describes the new look instead of contradicting the base lock.
function presentLocksFor(
  seg: {
    characters_in_scene?: string[];
    wardrobe_state?: { character: string; outfit: string; outfit_materials?: string; hair?: string }[];
  },
  breakdown: StoryboardGenerationOutput
): CharacterLock[] {
  const locks = breakdown.character_locks ?? [];
  const byName = new Map(locks.map((l) => [l.name.trim().toLowerCase(), l]));
  const wardrobeByName = new Map(
    (seg.wardrobe_state ?? [])
      .filter((w) => w && (w.character ?? "").trim() && (w.outfit ?? "").trim())
      .map((w) => [w.character.trim().toLowerCase(), w])
  );
  return (seg.characters_in_scene ?? [])
    .map((n) => {
      const lock = byName.get((n ?? "").trim().toLowerCase());
      if (!lock) return undefined;
      const wardrobe = wardrobeByName.get(lock.name.trim().toLowerCase());
      if (!wardrobe) return lock;
      return {
        ...lock,
        costume: wardrobe.outfit,
        wardrobe_materials: wardrobe.outfit_materials || lock.wardrobe_materials,
        hair: wardrobe.hair || lock.hair,
      };
    })
    .filter((l): l is CharacterLock => !!l);
}

/**
 * TẦNG 9 turn-taking normalisation + SAFETY CLAMP. Runs once on a fresh
 * breakdown so both dialogue forms stay consistent and the multi-speaker
 * feature can never over-constrain a Veo clip (the user's explicit caution):
 *  - mirror single dialogue/speaker ↔ dialogue_lines[0]
 *  - drop empty turns; CAP at 3 turns / 2 distinct main speakers per clip
 *  - enforce strictly sequential, non-overlapping time windows (0-10s)
 *  - ensure every on-screen speaker is listed in characters_in_scene
 *  - if only ONE real turn remains, collapse back to the simple single-line form
 */
/** The rewrite/generation model occasionally writes PRODUCTION COMMENTARY into
 * continuity_note ("line moved to segment 4 due to word count", "248 wpm") —
 * that text is fed to Veo verbatim and corrupts the clip. Detect meta notes
 * and replace them with a clean physical-state carry-over. */
function sanitizeContinuityNotes(breakdown: StoryboardGenerationOutput): void {
  const META =
    /moved to segment|word count|word-count|\bwpm\b|\bs\/word\b|\d+(\.\d+)?s per word|duration constraint|within the 10|10-second duration|speaking rate|to fit within|verbatim text|this segment ends with the dialogue|due to (word|time|duration)/i;
  for (const seg of breakdown.segments) {
    const note = (seg.continuity_note ?? "").trim();
    const quotesALine =
      !!note &&
      [seg.dialogue ?? "", ...(seg.dialogue_lines ?? []).map((t) => t.text ?? "")]
        .filter((t) => t.trim().length > 12)
        .some((t) => note.includes(t.trim()));
    if (note && (META.test(note) || quotesALine)) {
      seg.continuity_note =
        "Carry this segment's final physical state — positions, held props, poses and emotional register — unchanged into the next segment.";
    }
  }
}

function exactCharacterMention(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  try {
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "iu").test(text);
  } catch {
    return text.toLocaleLowerCase().includes(name.toLocaleLowerCase());
  }
}

/**
 * A missing characters_in_scene field is unsafe: downstream reference
 * importers cannot know which uploaded portraits belong to the clip and will
 * attach every character. Repair legacy/model output to the smallest cast
 * explicitly named by this segment, always adding dialogue speakers.
 */
function enforceSceneCastContract(breakdown: StoryboardGenerationOutput): void {
  const locks = breakdown.character_locks ?? [];
  if (locks.length === 0) return;
  const byLower = new Map(locks.map((lock) => [lock.name.trim().toLowerCase(), lock.name.trim()]));
  for (const seg of breakdown.segments) {
    const hasStructuredTurns = (seg.dialogue_lines?.length ?? 0) > 0;
    // Preserve an intentional [] hands-only cast. Only repair a missing field.
    if (Array.isArray(seg.characters_in_scene)) {
      seg.characters_in_scene = [
        ...new Set(
          seg.characters_in_scene
            .map((name) => byLower.get((name ?? "").trim().toLowerCase()))
            .filter((name): name is string => !!name)
        ),
      ];
      continue;
    }

    const corpus = [
      seg.title,
      seg.first_frame_prompt,
      seg.motion_prompt,
      seg.continuity_note,
      seg.dialogue,
      hasStructuredTurns ? "" : seg.speaker,
      ...(seg.dialogue_lines ?? []).flatMap((turn) => [
        turn.delivery === "off_screen" || turn.delivery === "voiceover"
          ? ""
          : turn.speaker,
        turn.text,
      ]),
    ]
      .filter(Boolean)
      .join(" ");
    const inferred = locks
      .filter((lock) => exactCharacterMention(corpus, lock.name.trim()))
      .map((lock) => lock.name.trim());
    const speakerNames = [
      hasStructuredTurns ? "" : seg.speaker,
      ...(seg.dialogue_lines ?? [])
        .filter(
          (turn) =>
            turn.delivery !== "off_screen" && turn.delivery !== "voiceover"
        )
        .map((turn) => turn.speaker),
    ]
      .map((name) => byLower.get((name ?? "").trim().toLowerCase()))
      .filter((name): name is string => !!name);
    const cast = [...new Set([...inferred, ...speakerNames])];
    // Never invent a visible character when the segment does not name one.
    // An empty cast is safer than silently assigning the first project lock.
    seg.characters_in_scene = cast;
  }
}

/**
 * Persist the authoritative map into the storyboard JSON itself. New model
 * responses normally provide it; this deterministic pass repairs omissions
 * from older projects and replaces unsafe doorway/edge topology before any
 * board or video prompt is assembled.
 */
function enforceSpatialTopology(breakdown: StoryboardGenerationOutput): void {
  for (const seg of breakdown.segments) {
    const resolved = resolveSpatialLayout({
      layout: seg.spatial_layout,
      setting: seg.first_frame_prompt,
      motion: seg.motion_prompt,
      characterNames: seg.characters_in_scene,
    });
    if (resolved) seg.spatial_layout = resolved;
  }
}

/** Normalize a spoken line so the same sentence matches across the approved
 * script and the generated JSON (quotes, spacing and case differ). */
function lineKey(text: string): string {
  return (text ?? "")
    .toLowerCase()
    .replace(/[“”"«»‘’']/g, "")
    .replace(/[.,!?;:…]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Build "spoken line → speaker label" from the approved Stage-1 script, which
 * is emitted as `<SpeakerName>: "the line"`. This is language- and cast-
 * agnostic: it reads whatever labels the script actually used, so it works for
 * any story (two people, a family, colleagues, a narrator…) without assuming
 * any particular relationship or pronoun system.
 */
function scriptSpeakerIndex(sourceScript?: string | null): Map<string, string> {
  const index = new Map<string, string>();
  if (!sourceScript) return index;
  for (const raw of sourceScript.split(/\r?\n/)) {
    // "Name: "line"" — the label is short, the line is what follows the colon.
    const m = raw.match(/^\s*([^:]{1,40}?)\s*:\s*(.+?)\s*$/);
    if (!m) continue;
    const label = (m[1] ?? "").trim();
    const text = (m[2] ?? "").trim();
    // Skip the script's structural keys (TITLE:, ACTION:, IN SCENE:, …).
    if (!label || !text) continue;
    if (/^(title|core message|characters|segment\s*\d*|in scene|action|dialogue|vo)$/i.test(label)) {
      continue;
    }
    const key = lineKey(text);
    if (key && !index.has(key)) index.set(key, label);
  }
  return index;
}

/**
 * SPEAKER ATTRIBUTION — the storyboard model sometimes credits a line to the
 * wrong cast member (every line collapsing onto the first character). Fix it
 * from evidence, never from guesswork:
 *   1) the approved script's own speaker label for that exact line wins;
 *   2) otherwise keep the model's value when it matches a real cast name;
 *   3) otherwise leave it EMPTY so the preview shows it as unassigned instead
 *      of silently pinning it on the first character.
 * No language-, gender- or relationship-specific rules are baked in.
 */
function repairTurnSpeakers(
  turns: {
    speaker: string;
    delivery?: "on_screen" | "off_screen" | "voiceover";
    text: string;
    start_s?: number;
    end_s?: number;
  }[],
  cast: { name: string }[],
  scriptIndex: Map<string, string>
): void {
  if (cast.length === 0) return;
  const byLower = new Map(cast.map((c) => [c.name.trim().toLowerCase(), c.name]));
  for (const turn of turns) {
    const fromScript = scriptIndex.get(lineKey(turn.text));
    const scriptMatch = fromScript ? byLower.get(fromScript.toLowerCase()) : undefined;
    if (scriptMatch) {
      turn.speaker = scriptMatch;
      continue;
    }
    const modelMatch = byLower.get((turn.speaker ?? "").trim().toLowerCase());
    turn.speaker = modelMatch ?? "";
  }
}

function normalizeDialogue(
  breakdown: StoryboardGenerationOutput,
  sourceScript?: string | null
): void {
  const MAX_TURNS = 3;
  const cast = (breakdown.character_locks ?? [])
    .filter((c) => (c?.name ?? "").trim())
    .map((c) => ({ name: c.name.trim() }));
  const scriptIndex = scriptSpeakerIndex(sourceScript);
  for (const seg of breakdown.segments) {
    let turns = Array.isArray(seg.dialogue_lines) ? seg.dialogue_lines : [];
    // Seed from the single-line form when the model only filled that.
    if (turns.length === 0 && seg.dialogue && seg.dialogue.trim()) {
      turns = [{ speaker: (seg.speaker ?? "").trim(), text: seg.dialogue.trim() }];
    }
    // Keep only real spoken text, cap the count.
    turns = turns
      .filter((t) => t && typeof t.text === "string" && t.text.trim())
      .slice(0, MAX_TURNS)
      .map((t) => {
        const speaker = (t.speaker ?? "").trim();
        return {
          speaker,
          delivery:
            t.delivery === "off_screen" || t.delivery === "voiceover"
              ? t.delivery
              : speaker
                ? "on_screen"
                : "voiceover",
          camera_beat:
            typeof t.camera_beat === "number" &&
            Number.isInteger(t.camera_beat)
              ? t.camera_beat
              : undefined,
          text: t.text.trim(),
          start_s: typeof t.start_s === "number" ? t.start_s : undefined,
          end_s: typeof t.end_s === "number" ? t.end_s : undefined,
        };
      });

    // Re-attribute from the approved script BEFORE merging (merge compares
    // speakers, so a wrong label would merge two different people's lines).
    repairTurnSpeakers(turns, cast, scriptIndex);

    // Preserve intentional same-speaker line breaks and pauses: they carry
    // performance rhythm. Remove only an exact consecutive duplicate instead
    // of concatenating distinct thoughts into one flat delivery.
    const mergedTurns: typeof turns = [];
    for (const t of turns) {
      const last = mergedTurns[mergedTurns.length - 1];
      if (
        last &&
        last.speaker.toLowerCase() === t.speaker.toLowerCase() &&
        last.delivery === t.delivery &&
        last.text.trim().toLocaleLowerCase("vi") === t.text.trim().toLocaleLowerCase("vi")
      ) {
        // Keep the first wording and extend its delivery window when the model
        // emitted the exact same line twice.
        last.end_s = t.end_s ?? last.end_s;
      } else {
        mergedTurns.push({ ...t });
      }
    }
    turns = mergedTurns;

    // Use the same >190 wpm boundary as Layer A. Previously this normalizer
    // preserved 200 wpm windows while the validator rejected them, forcing
    // Layer C to spend two repair calls on a purely mechanical clock.
    const clipSeconds = Number.isFinite(seg.duration_seconds) && seg.duration_seconds > 0
      ? seg.duration_seconds
      : 10;
    turns = ensureDialogueClock(turns, clipSeconds);

    // Bind every on-screen voice to one concrete storyboard camera beat. The
    // beat itself must name that speaker; otherwise the compiled prompt cannot
    // prove who is visible while the line is delivered.
    turns = turns.map((turn) => {
      if (!turn.speaker || turn.delivery !== "on_screen") {
        return { ...turn, camera_beat: undefined };
      }
      const declaredIndex = (turn.camera_beat ?? 0) - 1;
      const declaredBeat = seg.beats?.[declaredIndex];
      if (
        declaredBeat &&
        exactCharacterMention(
          `${declaredBeat.beat ?? ""} ${declaredBeat.camera ?? ""}`,
          turn.speaker
        )
      ) {
        return turn;
      }
      const inferredIndex = (seg.beats ?? []).findIndex((beat) =>
        exactCharacterMention(
          `${beat.beat ?? ""} ${beat.camera ?? ""}`,
          turn.speaker
        )
      );
      if (inferredIndex >= 0) {
        return { ...turn, camera_beat: inferredIndex + 1 };
      }

      // Camera coverage and dialogue ownership are independent. When no beat
      // shows the named speaker, keep the listener/reaction framing intact and
      // render the named voice off-screen. Never pull the speaker into frame or
      // let the visible listener inherit their lip-sync.
      return { ...turn, delivery: "off_screen", camera_beat: undefined };
    });

    // Only an on-screen delivery requires the speaker's face in the camera
    // beat. Named off-screen speech remains bound to that person's voice.
    if (turns.length > 0) {
      const onScreen = new Set((seg.characters_in_scene ?? []).map((n) => n.trim()).filter(Boolean));
      for (const t of turns) {
        if (t.speaker && t.delivery === "on_screen") onScreen.add(t.speaker);
      }
      seg.characters_in_scene = Array.from(onScreen);
    }

    // Write both forms back. Collapse to single-line when only one turn remains
    // — but KEEP the timed dialogue_lines entry so exports never emit
    // start_sec/end_sec = null (Veo mis-times untimed lines).
    if (turns.length > 1) {
      seg.dialogue_lines = turns;
      seg.dialogue = turns[0]!.text;
      seg.speaker = turns[0]!.speaker;
    } else if (turns.length === 1) {
      const only = turns[0]!;
      if (only.start_s == null || only.end_s == null || only.end_s <= only.start_s) {
        const dur = Math.max(1.2, only.text.split(/\s+/).length * 0.42);
        only.start_s = 0.3;
        only.end_s = Math.round(Math.min(0.3 + dur, 9.5) * 10) / 10;
      }
      seg.dialogue_lines = [only];
      seg.dialogue = only.text;
      seg.speaker = only.speaker;
    } else {
      seg.dialogue_lines = undefined;
    }

    const clockErrors = dialogueClockErrors(seg.dialogue_lines, clipSeconds);
    if (clockErrors.length > 0) {
      // Keep processing the remaining scenes. The semantic/export validators
      // still report this exact capacity defect, but one long line must never
      // prevent speaker-camera binding, cast repair, voice locking and audio
      // authority normalization for every later scene.
      continue;
    }
  }
}

/** Hard post-model guard for wordless cooking profiles. Prompt instructions are
 * advisory; this clamp guarantees a model can never reintroduce narration. */
function enforceCookingContract(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput
): void {
  if (input.genre !== "cooking") return;
  const wordless = ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(
    input.cooking_style ?? ""
  );
  if (wordless) {
    for (const segment of breakdown.segments) {
      segment.dialogue = "";
      segment.speaker = "";
      segment.dialogue_lines = undefined;
    }
  }
}

/** Cast list for the board/keyframe builders (name + locked look + child flag). */
function presentCastFor(
  seg: { characters_in_scene?: string[] },
  breakdown: StoryboardGenerationOutput,
  referenceNames: Set<string> = new Set()
): { name: string; description: string; isChild?: boolean }[] {
  return presentLocksFor(seg, breakdown).map((l) => ({
    name: l.name,
    description: characterLineForPrompt(l, referenceNames),
    isChild: !!l.is_child,
  }));
}

// ─── Shared: vision analysis of all uploads ───────────────────────────────
async function runAnalysis(
  input: StoryboardGenerationInput,
  provider: AIProvider,
  warnings: string[]
): Promise<StoryboardAnalysis> {
  const referencedCharacterNames = uploadedCharacterNameSet(input);
  const analysis: StoryboardAnalysis = {
    characterDescriptions: {},
    productDescriptions: {},
    ingredientDescriptions: {},
    backgroundDescription: "",
  };

  // Fashion outfits were already read garment by garment when the user
  // attached them; their locked costume text is the description. Describing
  // the photos again would also describe the shop model wearing them.
  const fashionByName = new Map(
    placementItems(input.product_placements)
      .filter((item) => item.fashion)
      .map((item) => [item.name.trim().toLowerCase(), item] as const)
  );
  const productsToRead = (input.product_images ?? []).filter((p) => !fashionByName.has(p.name.trim().toLowerCase()));
  for (const item of fashionByName.values()) {
    analysis.productDescriptions[item.name] =
      `Outfit worn by ${item.worn_by || "the main character"} — garments only, never the shop model: ${outfitCostume(item)}`;
  }

  // Only real image BYTES trigger (paid) vision analysis. A Nano Flow declared
  // reference carries no bytes here (the photo is attached in the extension),
  // so it must never trigger analysis or a wasted vision call.
  const hasImages =
    (input.character_images ?? []).some((c) => (c.images?.length ?? 0) > 0) ||
    (!input.product_ir && productsToRead.some((p) => (p.images?.length ?? 0) > 0)) ||
    (input.ingredient_images?.length ?? 0) > 0 ||
    (input.background_images ?? []).some((b) => (b.images?.length ?? 0) > 0);

  if (hasImages) {
    try {
      const a = await analyzeReferenceImages({
        characters: input.character_images?.filter((c) => (c.images?.length ?? 0) > 0),
        // Affiliate Product IR was already produced by one explicit, reviewable
        // vision pass. Never charge for a second product-analysis call here.
        products: input.product_ir ? undefined : productsToRead,
        ingredients: input.ingredient_images,
        backgrounds: input.background_images,
        provider,
        contentMode: input.genre === "cooking" ? "cooking" : "general",
      });
      analysis.characterDescriptions = a.characterDescriptions;
      analysis.productDescriptions = { ...analysis.productDescriptions, ...a.productDescriptions };
      analysis.ingredientDescriptions = a.ingredientDescriptions;
      analysis.backgroundDescription = a.backgroundDescription;
    } catch (err) {
      if (shouldAbortAiPipeline(err)) throw err;
      const msg = err instanceof Error ? err.message : "Unknown error";
      warnings.push(`Image analysis failed: ${msg}`);
      console.error("[Storyboard] Image analysis failed:", err);
    }
  }

  if (input.product_ir?.review_status === "approved") {
    const productKey = input.product_images?.[0]?.name || input.product_ir.product_name;
    analysis.productDescriptions[productKey] = [
      input.product_ir.product_reference_lock,
      ...input.product_ir.visible_features,
    ].filter(Boolean).join(" ");
  }

  // Cách 1 — per-scene location SETS (upload mode). Analyze each uploaded place
  // on its own so the script can stage each assigned 10s shot inside it.
  const locSets = (input.location_sets ?? []).filter(
    (s) => s && s.name?.trim() && (s.images?.length ?? 0) > 0
  );
  if (input.location_mode === "upload" && locSets.length > 0) {
    try {
      analysis.locationSetDescriptions = await analyzeLocationSets({
        sets: locSets,
        provider,
      });
    } catch (err) {
      if (shouldAbortAiPipeline(err)) throw err;
      const msg = err instanceof Error ? err.message : "Unknown error";
      warnings.push(`Location analysis failed: ${msg}`);
      console.error("[Storyboard] Location set analysis failed:", err);
    }
  }

  if (input.character_descriptions) {
    for (const char of input.character_descriptions) {
      // Uploaded character photos stay image-only. Never let the menu's
      // FORCE_REF text, height or body preset become a competing description.
      if (referencedCharacterNames.has(char.name.trim().toLowerCase())) continue;
      const existing = analysis.characterDescriptions[char.name];
      if (existing) {
        analysis.characterDescriptions[char.name] = `${existing}. Additional: ${char.appearance}`;
      } else if (char.appearance) {
        analysis.characterDescriptions[char.name] = char.appearance;
      }
    }
  }

  return analysis;
}

/** Affiliate delivery durations are a user choice, not a model inference. Keep
 * the existing 10s pipeline for every other project and deterministically stamp
 * only affiliate clips after the storyboard JSON returns. */
function enforceAffiliateDeliveryDuration(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput
): void {
  if (input.content_subtype !== "affiliate_short") return;
  const plan = input.affiliate_duration_seconds === 15
    ? [10, 5]
    : input.affiliate_duration_seconds === 30
      ? [10, 10, 10]
      : [10, 10];
  breakdown.segments = breakdown.segments.slice(0, plan.length);
  breakdown.segments.forEach((segment, index) => {
    segment.segment_number = index + 1;
    segment.duration_seconds = plan[index]!;
    if (Array.isArray(segment.dialogue_lines)) {
      segment.dialogue_lines = segment.dialogue_lines
        .filter((line) => Number(line.start_s ?? 0) < plan[index]!)
        .map((line) => ({
          ...line,
          start_s: Math.max(0, Math.min(Number(line.start_s ?? 0), plan[index]! - 0.5)),
          end_s: Math.max(0.5, Math.min(Number(line.end_s ?? plan[index]!), plan[index]!)),
        }))
        .filter((line) => line.end_s > line.start_s);
    }
  });
  breakdown.total_duration_seconds = plan.reduce((sum, duration) => sum + duration, 0);
}

function buildIngredientsText(
  input: StoryboardGenerationInput,
  analysis: StoryboardAnalysis
): string | undefined {
  if (input.genre === "cooking" && input.cooking_recipe) {
    return `Use the canonical Recipe IR and the segment's visible action as the filter. Show only ingredient ids used in the current step (the full set appears only in the mise-en-place clip), preserving each ingredient's real state and causal raw→cut→cooked transition.`;
  }
  const parts: string[] = [];
  for (const ing of input.ingredient_images ?? []) {
    const desc = analysis.ingredientDescriptions[ing.name] || ing.description;
    parts.push(desc ? `${ing.name} (${desc})` : ing.name);
  }
  return parts.length > 0 ? parts.join("; ") : undefined;
}

function enhanceInput(
  input: StoryboardGenerationInput,
  analysis: StoryboardAnalysis
): StoryboardGenerationInput {
  const enhanced = { ...input };
  const referencedCharacterNames = uploadedCharacterNameSet(input);

  if (enhanced.character_descriptions) {
    enhanced.character_descriptions = enhanced.character_descriptions.map((character) =>
      referencedCharacterNames.has(character.name.trim().toLowerCase())
        ? {
            ...character,
            appearance: "",
            height_cm: undefined,
            body_type: undefined,
          }
        : character
    );
  }

  if (analysis.backgroundDescription) {
    enhanced.setting = enhanced.setting
      ? `${enhanced.setting}. Visual reference: ${analysis.backgroundDescription}`
      : analysis.backgroundDescription;
  }

  // Cách 1 — stamp each uploaded location set with its vision description so the
  // breakdown prompt can bind each assigned 10s shot to its real place.
  if (analysis.locationSetDescriptions && (enhanced.location_sets?.length ?? 0) > 0) {
    const descByName = analysis.locationSetDescriptions;
    enhanced.location_sets = enhanced.location_sets!.map((s) => ({
      ...s,
      description: descByName[s.name?.trim()] || s.description || "",
    }));
  }

  const extra: string[] = [];

  // COLOR / LOOK LOCK: the user picked a colour grade / film look → lock it into
  // the script, keyframes and Veo prompts so the whole video carries that colour.
  const colorDirective = colorLookDirective(input.color_look, input.color_look_custom);
  if (colorDirective) extra.push(colorDirective);

  // LOCATION LOCK: a real location photo was uploaded — the whole video is
  // staged inside THAT place; the LLM must never invent a different set.
  if ((input.background_images?.length ?? 0) > 0) {
    extra.push(
      `LOCATION LOCK — the user uploaded a REAL photo of the location. Stage EVERY segment inside THIS exact place (its real layout, furniture, colours, materials and light — see the setting description). Do not invent, swap or "upgrade" the location, and do not move any scene to a different set.`
    );
  }

  // Keep the menu name-to-photo binding, but never convert the uploaded pixels
  // into a prose identity. Referenced characters get name/role/action only;
  // all appearance fields defer to the attached image.
  const refNames = (input.character_images ?? [])
    .filter((entry) => (entry.images?.length ?? 0) > 0 || entry.isReference === true)
    .map((entry) => entry.name.trim())
    .filter(Boolean);
  if (refNames.length > 0 && enhanced.main_character) {
    // Keep the story role/name, but remove a free-text appearance brief that
    // would otherwise compete with the attached pixels in the writer stage.
    enhanced.main_character = refNames.join(", ");
  }
  const textOnlyNames = Object.keys(analysis.characterDescriptions).filter(
    (name) => !referencedCharacterNames.has(name.trim().toLowerCase())
  );
  const charNames = [...new Set([...refNames, ...textOnlyNames])];
  if (charNames.length > 0) {
    const textOnlyLines = textOnlyNames
      .map((name) => `"${name}": ${analysis.characterDescriptions[name]}`)
      .join(" | ");
    extra.unshift(
      `USER MENU CAST CONTRACT — HIGHEST PRIORITY: the user defined ${charNames.length} separate named character group(s), in this exact order: ${charNames.join(", ")}. Create one character_lock per group and preserve every name-to-photo binding one-to-one. Never collapse, merge, swap, omit or rename these people. For these uploaded-reference characters (${refNames.join(", ") || "none"}), the attached named image is the ONLY identity/anatomy authority: do not analyze, infer, list or restate face, face shape, skin, hair, eyebrows, eyelashes, eyes, body, age or height in character_lock, first_frame_prompt, motion_prompt, beats or camera text. Wardrobe is NOT copied from the reference: character_lock.costume and wardrobe_materials must declare one concrete story-appropriate outfit, then keep it identical across clips unless the script explicitly motivates a wardrobe_state change. Mention only the exact character name, story-locked outfit, role, position, action, expression and dialogue. Use a neutral reference sentinel only in required identity/anatomy fields, never in costume. The only rendering exclusions allowed for a referenced character are: ${REFERENCE_CHARACTER_ANTI_PLASTIC}.${textOnlyLines ? ` Text-only character descriptions: ${textOnlyLines}` : ""}`
    );
  }

  const productNames = Object.keys(analysis.productDescriptions);
  if (productNames.length > 0) {
    extra.push(
      input.genre === "cooking"
        ? `FINISHED-DISH VISUAL REFERENCE — use for the opening money-shot hook (the finished dish only, with one appetising trigger interaction) and again for the final plating payoff when the dish is served into the eating vessel; never treat it as retail packaging: ${productNames
            .map((n) => `"${n}": ${analysis.productDescriptions[n]}`)
            .join(". ")}`
        : `${placementItems(input.product_placements).length
            ? "Visual descriptions of the attached placement items (outfits are WORN by their character, products/props follow the PRODUCT PLACEMENT CONTRACT)"
            : "Products to feature"}: ${productNames
            .map((n) => `"${n}": ${analysis.productDescriptions[n]}`)
            .join(". ")}`
    );
  }
  const ingredientsText = buildIngredientsText(input, analysis);
  if (ingredientsText) {
    extra.push(
      input.genre === "cooking"
        ? `Named cooking ingredients governed by the canonical Recipe IR and current step: ${ingredientsText}`
        : `Named auxiliary objects/components to show only when the scene explicitly calls for them: ${ingredientsText}. These are ordinary props/components, NOT food or cooking ingredients.`
    );
  }
  if (extra.length > 0) {
    enhanced.custom_instructions = [enhanced.custom_instructions, ...extra]
      .filter(Boolean)
      .join(". ");
  }

  return enhanced;
}

/**
 * The setup menu is authoritative. Reconcile model-created locks back to the
 * user's named character groups so a multi-character brief can never collapse
 * to only the first person or silently rename/swap the cast.
 */
function enforceMenuCharacterContract(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput,
  analysis: StoryboardAnalysis
): void {
  const referencedCharacterNames = uploadedCharacterNameSet(input);
  // The user's menu is the single source of truth for character names: use
  // each name VERBATIM as typed (never "correct", re-case or normalise it).
  // Consistency is enforced the other way around — all generated text is
  // rewritten to match THIS exact spelling.
  const menuCharacters =
    input.character_descriptions && input.character_descriptions.length > 0
      ? input.character_descriptions.map((c) => ({
          name: c.name.trim(),
          role: c.role.trim(),
          appearance: referencedCharacterNames.has(c.name.trim().toLowerCase())
            ? ""
            : c.appearance,
          isChild: !!c.is_child,
          heightCm: c.height_cm,
          bodyType: c.body_type,
          hasReference: referencedCharacterNames.has(c.name.trim().toLowerCase()),
        }))
      : (input.character_images ?? []).map((c) => ({
          name: c.name.trim(),
          role: "",
          appearance: "",
          isChild: false,
          heightCm: undefined,
          bodyType: undefined,
          hasReference: (c.images?.length ?? 0) > 0,
        }));
  const menu = menuCharacters.filter((c) => c.name);
  if (menu.length === 0) return;

  const modelLocks = Array.isArray(breakdown.character_locks)
    ? breakdown.character_locks
    : [];
  const used = new Set<CharacterLock>();
  const renamed = new Map<string, string>();

  // GENDER-AWARE PAIRING: reserve every exact menu-name match BEFORE pairing
  // any invented model locks. Without that reservation, an earlier menu entry
  // can steal a later entry's exact lock by position, reversing identities,
  // voices and wardrobe.
  const genderFromText = (t?: string | null): "male" | "female" | undefined =>
    /\bfemale\b|phụ nữ|cô gái|\bnữ\b|\bwoman\b|\bshe\b|\bher\b/i.test(t ?? "")
      ? "female"
      : /\bmale\b|đàn ông|chàng trai|\bnam giới\b|\bman\b|\bhe\b|\bhis\b|\bhim\b/i.test(t ?? "")
        ? "male"
        : undefined;
  const modelLockGender = (l: CharacterLock): "male" | "female" | undefined =>
    l.gender ?? genderFromText(`${l.gender_age ?? ""} ${l.signature_features ?? ""}`);

  const menuNameSet = new Set(menu.map((entry) => entry.name.toLowerCase()));
  const reservedExactLocks = new Set(
    modelLocks.filter((lock) => menuNameSet.has(lock.name.trim().toLowerCase()))
  );

  const menuLocks = menu.map((entry): CharacterLock => {
    const entryGender = genderFromText(
      `${entry.role} ${entry.hasReference ? "" : analysis.characterDescriptions[entry.name] || entry.appearance}`
    );
    const exact = modelLocks.find(
      (l) =>
        !used.has(l) &&
        l.name.trim().toLowerCase() === entry.name.toLowerCase()
    );
    // Prefer an unused model lock with the SAME gender; fall back to the
    // positional lock only when genders don't conflict. A conflicting
    // positional lock is skipped entirely (fresh menu lock is safer than a
    // cross-gender merge).
    const availableInventedLocks = modelLocks.filter(
      (lock) => !used.has(lock) && !reservedExactLocks.has(lock)
    );
    const sameGender = entryGender
      ? availableInventedLocks.find((l) => modelLockGender(l) === entryGender)
      : undefined;
    const positional = availableInventedLocks.find(
      (candidate) =>
        !entryGender ||
        !modelLockGender(candidate) ||
        modelLockGender(candidate) === entryGender
    );
    const existing = exact ?? sameGender ?? positional;
    const visualDescription =
      analysis.characterDescriptions[entry.name] || entry.appearance || "";
    const bodyType =
      entry.bodyType === "slim"
        ? "slim build"
        : entry.bodyType === "stocky"
          ? "stocky/full build"
          : entry.bodyType === "standard"
            ? "standard proportional build"
            : "";
    const physicalBuild = [
      bodyType,
      entry.heightCm ? `approximately ${entry.heightCm} cm tall` : "",
    ].filter(Boolean).join(", ");

    if (existing) {
      used.add(existing);
      const oldName = existing.name.trim();
      if (oldName && oldName.toLowerCase() !== entry.name.toLowerCase()) {
        renamed.set(oldName.toLowerCase(), entry.name);
      }
      const reconciled: CharacterLock = {
        ...existing,
        name: entry.name,
        gender: entryGender ?? existing.gender,
        is_child: entry.isChild || existing.is_child,
        build: physicalBuild || existing.build,
        signature_features:
          existing.signature_features ||
          visualDescription ||
          "match the uploaded character menu reference",
      };
      if (!entry.hasReference) return reconciled;

      // Reference-only character lock: retain story/audio state but erase all
      // model/vision-authored appearance prose. The attached named pixels win.
      return {
        ...reconciled,
        gender_age: "",
        gender: entryGender ?? existing.gender,
        is_child: entry.isChild ? true : undefined,
        build: "",
        skin_tone: "",
        face_structure: undefined,
        skin_texture: undefined,
        eye_details: undefined,
        eyebrow_details: undefined,
        eyelash_details: undefined,
        nose_lips_details: undefined,
        hair: "",
        hair_details: undefined,
        eyes: "",
        costume: existing.costume,
        wardrobe_materials: existing.wardrobe_materials,
        signature_features: "",
        dna: undefined,
      };
    }

    if (entry.hasReference) {
      return {
        name: entry.name,
        gender: entryGender,
        is_child: entry.isChild,
        gender_age: "",
        build: "",
        skin_tone: "",
        hair: "",
        eyes: "",
        costume: "",
        signature_features: "",
        default_expression: "neutral natural expression",
        render_style: input.style,
      };
    }

    return {
      name: entry.name,
      gender: entryGender,
      is_child: entry.isChild,
      gender_age: entry.isChild
        ? "child matching the uploaded menu reference"
        : "adult matching the uploaded menu reference",
      build: physicalBuild || "match the uploaded menu reference",
      skin_tone: "match the uploaded menu reference",
      face_structure: "match the uploaded menu reference, preserving natural facial asymmetry",
      skin_texture:
        "living age-appropriate skin with zone-varying pores, fine vellus hair, follicles, subtle uneven tone and small natural imperfections; no beauty smoothing",
      eye_details:
        "match the uploaded reference: anatomical eyelids, iris fibres, moist catchlights, off-white sclera and real tear line",
      eyebrow_details:
        "match the uploaded reference: individual rooted brow hairs, natural growth direction, density gradient, small gaps and mild asymmetry",
      eyelash_details:
        "match the uploaded reference: individual upper and lower lashes with varied spacing, length, curvature and direction",
      nose_lips_details:
        "match the uploaded reference: stable nose/cartilage geometry, natural lip lines, edge softness and realistic hydration",
      hair: "match the uploaded menu reference",
      hair_details:
        "match the uploaded reference hairline, temples, parting, roots, density and strand texture, including natural baby hairs and sparse flyaways",
      eyes: "match the uploaded menu reference",
      costume: "match the visible wardrobe in the uploaded menu reference",
      signature_features:
        visualDescription || "match the uploaded character menu reference",
      default_expression: "neutral natural expression",
      render_style: input.style,
    };
  });

  // A populated setup menu is a CLOSED cast. Model-created locks that are not
  // paired to a menu entry are discarded; keeping them is precisely how an
  // invented third person leaks into scene text and speaker ownership.
  const locks = menuLocks;

  breakdown.character_locks = locks;
  const canonicalByLower = new Map(locks.map((l) => [l.name.toLowerCase(), l.name]));

  // A segment often gives enough information to resolve a stray alias without
  // guessing: if all but one configured character are already named in that
  // scene, the one unknown structured name must map to the one missing menu
  // character. This repairs both characters_in_scene and speaker ownership.
  for (const seg of breakdown.segments) {
    const structuredNames = [
      ...(seg.characters_in_scene ?? []),
      seg.speaker ?? "",
      ...(seg.dialogue_lines ?? []).map((turn) => turn.speaker),
    ]
      .map((name) => name.trim())
      .filter(Boolean);
    const resolvedInScene = new Set(
      structuredNames
        .map((name) => canonicalByLower.get(name.toLowerCase()) ?? renamed.get(name.toLowerCase()))
        .filter((name): name is string => !!name)
    );
    const unknownInScene = [
      ...new Set(
        structuredNames.filter(
          (name) =>
            !canonicalByLower.has(name.toLowerCase()) && !renamed.has(name.toLowerCase())
        )
      ),
    ];
    const missingInScene = locks
      .map((lock) => lock.name)
      .filter((name) => !resolvedInScene.has(name));
    if (unknownInScene.length === 1 && missingInScene.length === 1) {
      renamed.set(unknownInScene[0]!.toLowerCase(), missingInScene[0]!);
    }
  }

  // STRAY-NAME REPAIR (MENU-DRIVEN — names themselves carry NO meaning): the
  // model sometimes uses an invented name for dialogue speakers/prose. The
  // user's menu cast is the only source of truth, so every stray name is
  // FILLED IN with a menu name using, in order:
  //   1. ELIMINATION — if only one menu lock is not already used as a speaker,
  //      the stray must be that person;
  //   2. the gender the MODEL ITSELF gave the stray in its own prose
  //      ("Linh, a female ~30...") matched against each unclaimed lock's
  //      user role / text-lock gender;
  //   3. order of first appearance across the remaining unclaimed locks.
  // The literal spelling of a personal name is never used to infer gender.
  const lockGender = (lock: CharacterLock): "male" | "female" | undefined =>
    lock.gender ?? genderFromText(`${lock.gender_age ?? ""} ${lock.signature_features ?? ""}`);
  const strayFirstSeen: string[] = [];
  const straySeen = new Set<string>();
  const usedLockNames = new Set<string>();
  for (const seg of breakdown.segments) {
    for (const raw of [seg.speaker, ...(seg.dialogue_lines ?? []).map((t) => t.speaker)]) {
      const name = (raw ?? "").trim();
      if (!name) continue;
      const lower = name.toLowerCase();
      const canonical = canonicalByLower.get(lower) ?? renamed.get(lower);
      if (canonical) {
        usedLockNames.add(canonical);
      } else if (!straySeen.has(lower)) {
        straySeen.add(lower);
        strayFirstSeen.push(name);
      }
    }
  }
  if (strayFirstSeen.length > 0) {
    const allProse = breakdown.segments
      .map((s) => `${s.title ?? ""}. ${s.first_frame_prompt ?? ""} ${s.motion_prompt ?? ""}`)
      .join(" ");
    // Read an explicit gender token from the nearby model prose only; never
    // infer gender from the spelling of the name itself.
    const strayProseGender = (stray: string): "male" | "female" | undefined => {
      const re = new RegExp(
        `\\b${stray.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b([^.]{0,70})`,
        "gi"
      );
      for (const m of allProse.matchAll(re)) {
        const g = genderFromText(m[1]);
        if (g) return g;
      }
      return undefined;
    };
    let unclaimed = locks.map((l) => l.name).filter((n) => !usedLockNames.has(n));
    for (const stray of strayFirstSeen) {
      if (unclaimed.length === 0) break;
      let target: string | undefined;
      if (unclaimed.length === 1) {
        target = unclaimed[0];
      } else {
        const g = strayProseGender(stray);
        if (g) {
          const byGender = unclaimed.filter(
            (n) => lockGender(locks.find((l) => l.name === n)!) === g
          );
          if (byGender.length === 1) target = byGender[0];
        }
        if (!target) target = unclaimed[0];
      }
      renamed.set(stray.toLowerCase(), target!);
      unclaimed = unclaimed.filter((n) => n !== target);
    }
  }

  const remapName = (name?: string | null): string => {
    const raw = (name ?? "").trim();
    if (!raw) return raw;
    const resolved = canonicalByLower.get(raw.toLowerCase()) ?? renamed.get(raw.toLowerCase());
    if (resolved) return resolved;
    throw new Error(
      `Tên nhân vật "${raw}" không có trong phần cài đặt. Danh sách hợp lệ: ${menu
        .map((entry) => entry.name)
        .join(", ")}. Kịch bản đã bị chặn để không gán nhầm thành lồng tiếng.`
    );
  };

  // NAME-TOKEN NORMALISATION: the model keeps producing case/spelling variants
  // of a locked name inside free text — Veo then renders a
  // THIRD person and mis-maps the speaker. Rewrite every case-insensitive
  // exact occurrence of each lock name back to its canonical spelling across
  // all prose fields, AND rewrite every paired stray/model name the same way
  // so prose and speaker fields stay consistent.
  const fixNameSpelling = (text?: string | null): string | undefined => {
    if (!text) return text ?? undefined;
    let out = text;
    const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const replaceExact = (source: string, oldName: string, canonical: string): string => {
      const pattern = new RegExp(
        `(^|[^\\p{L}\\p{N}])(${escapeRe(oldName)})(?=$|[^\\p{L}\\p{N}])`,
        "giu"
      );
      return source.replace(pattern, (whole, prefix: string, matched: string, offset: number) => {
        const before = source.slice(0, offset + prefix.length);
        // "Nam" can also be the country token in "Việt Nam". Never rewrite
        // that geographical phrase while repairing a character alias.
        if (matched.toLowerCase() === "nam" && /việt\s*$/iu.test(before)) return whole;
        return `${prefix}${canonical}`;
      });
    };
    for (const [oldLower, canonical] of renamed) {
      if (oldLower === canonical.toLowerCase()) continue;
      out = replaceExact(out, oldLower, canonical);
    }
    for (const lock of locks) {
      const name = lock.name.trim();
      if (!name) continue;
      out = replaceExact(out, name, name);
    }
    return out;
  };
  const fixNestedText = (value: unknown): unknown => {
    if (typeof value === "string") return fixNameSpelling(value) ?? value;
    if (Array.isArray(value)) return value.map(fixNestedText);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, fixNestedText(item)])
      );
    }
    return value;
  };

  breakdown.title = fixNameSpelling(breakdown.title) ?? breakdown.title;
  breakdown.synopsis = fixNameSpelling(breakdown.synopsis) ?? breakdown.synopsis;
  breakdown.thumbnail_title = fixNameSpelling(breakdown.thumbnail_title) ?? breakdown.thumbnail_title;
  breakdown.marketing_structure = fixNestedText(
    breakdown.marketing_structure
  ) as typeof breakdown.marketing_structure;
  if (breakdown.social_posts) {
    breakdown.social_posts = fixNestedText(breakdown.social_posts) as typeof breakdown.social_posts;
  }
  breakdown.character_locks = breakdown.character_locks.map((lock) => ({
    ...(fixNestedText(lock) as CharacterLock),
    name: canonicalByLower.get(lock.name.toLowerCase()) ?? lock.name,
  }));
  for (const seg of breakdown.segments) {
    if (Array.isArray(seg.characters_in_scene)) {
      seg.characters_in_scene = Array.from(
        new Set(
          seg.characters_in_scene
            .map(remapName)
            .filter((name) => canonicalByLower.has(name.toLowerCase()))
        )
      );
    }
    if (seg.speaker) seg.speaker = remapName(seg.speaker);
    if (Array.isArray(seg.dialogue_lines)) {
      seg.dialogue_lines = seg.dialogue_lines.map((line) => ({
        ...line,
        speaker: remapName(line.speaker),
        text: fixNameSpelling(line.text) ?? line.text,
      }));
    }
    seg.title = fixNameSpelling(seg.title) ?? seg.title;
    seg.first_frame_prompt = fixNameSpelling(seg.first_frame_prompt) ?? seg.first_frame_prompt;
    seg.motion_prompt = fixNameSpelling(seg.motion_prompt) ?? seg.motion_prompt;
    if (seg.dialogue) seg.dialogue = fixNameSpelling(seg.dialogue) ?? seg.dialogue;
    seg.continuity_note = fixNameSpelling(seg.continuity_note) ?? seg.continuity_note;
    if (seg.spatial_layout) {
      seg.spatial_layout = fixNestedText(seg.spatial_layout) as typeof seg.spatial_layout;
    }
    if (seg.scene_intent) {
      seg.scene_intent = fixNestedText(seg.scene_intent) as typeof seg.scene_intent;
    }
    if (seg.transition_in) {
      seg.transition_in = fixNestedText(seg.transition_in) as typeof seg.transition_in;
    }
    if (seg.state_ledger) {
      seg.state_ledger = fixNestedText(seg.state_ledger) as typeof seg.state_ledger;
    }
    if (Array.isArray(seg.wardrobe_state)) {
      seg.wardrobe_state = seg.wardrobe_state
        .map((state) => ({
          ...state,
          character: remapName(state.character),
        }))
        .filter((state) => canonicalByLower.has(state.character.toLowerCase()));
    }
    if (Array.isArray(seg.beats)) {
      seg.beats = seg.beats.map((b) => ({
        ...b,
        beat: fixNameSpelling(b.beat) ?? b.beat,
        camera: fixNameSpelling(b.camera) ?? b.camera,
      }));
    }
  }

  const allowedNames = new Set(menu.map((entry) => entry.name.toLowerCase()));
  for (const seg of breakdown.segments) {
    for (const name of seg.characters_in_scene ?? []) {
      if (!allowedNames.has(name.toLowerCase())) {
        throw new Error(`Cảnh ${seg.segment_number} còn chứa nhân vật ngoài phần cài đặt: ${name}.`);
      }
    }
    for (const speaker of [seg.speaker, ...(seg.dialogue_lines ?? []).map((line) => line.speaker)]) {
      const name = (speaker ?? "").trim();
      if (name && !allowedNames.has(name.toLowerCase())) {
        throw new Error(`Cảnh ${seg.segment_number} còn gán thoại cho nhân vật ngoài phần cài đặt: ${name}.`);
      }
    }
  }
}

// ─── Reference context derived from input + analysis + breakdown ──────────

interface RefContext {
  canChain: boolean;
  aspectRatio: AspectRatio;
  boardAspect: AspectRatio;
  quality: ImageQuality;
  /** Effective style for the IMAGE calls after the character_render override
   * ("photo" forces a photographic style even if the visual style is art). */
  boardStyle: string;
  beatsPerSegment: number;
  referenceExpressions: number;
  dialogueLanguage: string;
  faceImg?: string;
  productImg?: string;
  ingredientRefs: { img: string; name: string; desc?: string }[];
  /** Up to 2 LOCATION references so the image model rebuilds the real set(s)
   * faithfully. Each carries its location name; images from the SAME named
   * group are angles of one place, images from DIFFERENT groups are distinct
   * scenes (e.g. "Phòng khách" + "Phòng bếp"). */
  bgRefs: { img: string; name: string; angle: number; angleTotal: number }[];
  productDesc?: string;
  bgDesc?: string;
  preserveRealFace: boolean;
  charDescForPoster: string;
  charDesc: string;
  charDescDna: string;
  charDescVeo: string;
  /** Up to two menu-uploaded references per named character, in menu order. */
  characterRefs: {
    img: string;
    name: string;
    desc?: string;
    view: "front" | "profile";
  }[];
  /** All character names in the project (to silence non-speakers). */
  characterNames: string[];
  sceneBible?: SceneBible;
  productDnaText?: string;
  ingredientsText?: string;
  isCooking: boolean;
}

function buildRefContext(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput,
  analysis: StoryboardAnalysis,
  provider: AIProvider
): RefContext {
  const canChain = provider === "gemini";
  const referencedCharacterNames = uploadedCharacterNameSet(input);
  // Do not assume the first menu row is the one with a usable image. A user
  // may leave one character row empty while attaching a reference to another;
  // any real character image still switches the whole image-generation path
  // to the uploaded-reference contract.
  const faceImg = input.character_images
    ?.find((group) => (group.images?.length ?? 0) > 0)
    ?.images?.[0];
  const productImg = input.product_images?.[0]?.images?.[0];
  // Take up to 2 location references across ALL uploaded background groups,
  // tagged with the location name + angle index (the old code used only
  // background_images[0].images[0] — one angle of one place — so the model
  // never saw the rest and reinvented the set in each panel). 2 images can be
  // either 2 angles of ONE room or 2 DIFFERENT rooms — the group name tells
  // them apart, so a "Phòng khách" + "Phòng bếp" pair is labelled correctly.
  const bgRefs = (input.background_images ?? [])
    .flatMap((g) =>
      g.images.map((img, idx, arr) => ({
        img,
        name: g.name,
        angle: idx + 1,
        angleTotal: arr.length,
      }))
    )
    .slice(0, 2);
  const ingredientRefs = (input.ingredient_images ?? []).flatMap((group) =>
    group.images.slice(0, 2).map((img) => ({
      img,
      name: group.name,
      desc: analysis.ingredientDescriptions[group.name] ?? group.description,
    }))
  );

  const productName = input.product_images?.[0]?.name;
  const productDesc = productName ? analysis.productDescriptions[productName] : undefined;
  const bgDesc = analysis.backgroundDescription || undefined;

  // CHARACTER RENDER MODE (the user's explicit choice beats every heuristic):
  //  - "stylized": the ref photo only guides the look — real-face lock OFF.
  //  - "photo": HARD photoreal — force a photographic style for every image
  //    call even if the visual style is an art style, so boards can never
  //    drift into cartoon/illustration.
  //  - "auto" (default): previous behaviour.
  const renderMode = input.character_render ?? "auto";
  const creativeRoute = resolveCreativeRoute(input);
  const representation = creativeRoute.effective_character_representation;
  const preserveRealFace =
    !!faceImg && representation === "uploaded_photoreal";
  const boardStyle = (() => {
    if (["uploaded_photoreal", "generated_human"].includes(representation)) {
      return isPhotoStyle(input.style) ? input.style : "cinematic";
    }
    if (
      [
        "stick_figure",
        "illustrated_2d",
        "whiteboard_stick_figure",
        "hand_drawn_doodle",
        "flat_2d_cartoon",
        "chibi_illustration",
        "cinematic_cartoon",
        "comic_book",
        "layered_paper_cut",
      ].includes(representation)
    ) {
      return isPhotoStyle(input.style) ? "comic" : input.style;
    }
    if (
      representation === "stylized_3d" ||
      representation === "anthropomorphic_animal" ||
      representation === "anthropomorphic_object" ||
      representation === "claymation" ||
      representation === "low_poly_3d" ||
      representation === "semi_realistic_3d"
    ) {
      return isPhotoStyle(input.style) ? "3d_render" : input.style;
    }
    return renderMode === "photo" && !isPhotoStyle(input.style) ? "cinematic" : input.style;
  })();

  const charDescForPosterRaw = (breakdown.character_locks ?? [])
    .map((c) => characterLineForPrompt(c, referencedCharacterNames))
    .filter(Boolean)
    .join(". ");
  // When a real face photo governs identity, strip any LLM-invented eyewear
  // from the text so it can't contradict the photo (the model kept adding
  // glasses to a man who wears none).
  const charDescForPoster = preserveRealFace ? stripEyewear(charDescForPosterRaw) : charDescForPosterRaw;
  const shootSubject = productShootSubject(resolveInputProductShoot(input));
  const fallbackSubject =
    input.genre === "cooking" ? COOKING_HANDS_ONLY_SUBJECT : shootSubject || "the main character";
  const charDesc = charDescForPoster || fallbackSubject;
  const mainDnaRaw = breakdown.character_locks[0]?.dna;
  const charDescForShots = preserveRealFace ? charDesc : charDescForPoster || fallbackSubject;
  // IMAGE-FIRST: when a real photo locks the face, RELY ON THE PHOTO and drop
  // the AI-invented forensic DNA text entirely — it only ever contradicts the
  // photo (the root of the gender-flip and stray-glasses bugs). Use the text
  // DNA only when there is NO reference photo to lock to.
  const representationSubject: Partial<Record<typeof representation, string>> = {
    stick_figure:
      "a locked minimal stick-figure character with consistent stroke weight, head/body ratio, joint grammar, face marks and palette",
    illustrated_2d:
      "the script-defined character rendered in one locked 2D illustration language with stable line, proportions, palette and shading",
    stylized_3d:
      "the script-defined character rendered as one stable stylized 3D model with fixed proportions, mesh and material shader",
    anthropomorphic_animal:
      "the script-defined anthropomorphic animal with stable species anatomy, markings, scale, wardrobe and locomotion",
    anthropomorphic_object:
      "the script-defined anthropomorphic object with stable construction, material, scale and functional identity",
    whiteboard_stick_figure:
      "the script-defined stick-figure identity with one stable black stroke weight, head/body ratio, face marks and small distinguishing colour accent",
    hand_drawn_doodle:
      "the script-defined doodle identity with stable pencil-and-ink proportions, signature marks and purposeful colour accents",
    flat_2d_cartoon:
      "the script-defined flat 2D character with stable rounded silhouette, proportions, palette and restrained cel shading",
    chibi_illustration:
      "the script-defined chibi character with one stable large-head/small-body ratio, facial design, palette and identity markers",
    cinematic_cartoon:
      "the script-defined cinematic cartoon character with stable 2D/2.5D proportions, contours, facial design and cel shading",
    comic_book:
      "the script-defined comic-book character with stable ink contours, anatomy, halftone treatment, palette and identity marks",
    layered_paper_cut:
      "the script-defined paper-cut character built from the same stable layered shapes, cut edges, fibre texture and palette",
    claymation:
      "the script-defined claymation character with stable model proportions, facial features, matte clay material and handmade marks",
    low_poly_3d:
      "the script-defined low-poly character with one stable faceted mesh, facial planes, proportions and palette",
    semi_realistic_3d:
      "the script-defined semi-realistic 3D character with stable stylized anatomy, facial design, hair, clothing and materials",
    none:
      "no character, no face and no mascot; the environment, material or natural process is the only subject",
  };
  const charDescDna = preserveRealFace
    ? charDescForShots
    : shootSubject || (representationSubject[representation] ?? [charDescForShots, mainDnaRaw].filter(Boolean).join(". "));
  // Veo/Flow rejects prompts that read like real-person replication ("the exact
  // man in the photo, keep their real face, same identity"). For the text prompt
  // pasted into Veo, describe the character by NEUTRAL ATTRIBUTES instead — the
  // attached reference image still carries the likeness.
  const charDescVeo = preserveRealFace
    ? charDesc
    : charDescDna;

  // Menu references are the source of truth. Keep the first TWO uploads for
  // each named character (front, then profile/3-4) so multi-character boards
  // bind both identity angles to the correct person instead of silently using
  // only the first person's first photo.
  const characterRefs = (input.character_images ?? [])
    .flatMap((grp, groupIndex) => {
      const lock =
        breakdown.character_locks?.find(
          (l) => l.name.trim().toLowerCase() === grp.name.trim().toLowerCase()
        ) ?? breakdown.character_locks?.[groupIndex];
      return (grp.images ?? []).slice(0, 2).map((img, imageIndex) => ({
        img,
        name: lock?.name ?? grp.name,
        // Never turn an uploaded person back into a competing text identity.
        desc: undefined,
        view: imageIndex === 0 ? "front" as const : "profile" as const,
      }));
    });
  const characterNames = (breakdown.character_locks ?? [])
    .map((l) => l.name)
    .filter(Boolean);

  return {
    canChain,
    aspectRatio: input.aspect_ratio ?? "16:9",
    boardAspect: "16:9",
    quality: input.image_quality ?? "standard",
    boardStyle,
    beatsPerSegment: Math.min(5, Math.max(3, input.beats_per_segment ?? 3)),
    referenceExpressions: Math.min(3, Math.max(0, input.reference_expressions ?? 0)),
    dialogueLanguage: input.dialogue_language ?? "Vietnamese",
    faceImg,
    productImg,
    ingredientRefs,
    bgRefs,
    productDesc,
    bgDesc,
    preserveRealFace,
    charDescForPoster,
    charDesc,
    charDescDna,
    charDescVeo,
    characterRefs,
    characterNames,
    sceneBible: breakdown.scene_bible,
    productDnaText:
      input.genre === "cooking"
        ? `FINISHED HERO DISH (food reference, never packaging): ${
            breakdown.product_dna || productDesc || productName || input.cooking_recipe?.hero_visual || input.cooking_recipe?.dish_name || ""
          }`
        : breakdown.product_dna || productDesc || input.product_name || productName || undefined,
    ingredientsText: buildIngredientsText(input, analysis),
    isCooking: input.genre === "cooking",
  };
}

const MAX_BOARD_REFS = 8;

// Board reference set priority: menu character refs first, then the uploaded
// location overview, then product. Generated anchors are appended later and
// can never displace a user-uploaded menu reference.
// `presentNames` (CAST-SYNC): when a segment declares characters_in_scene,
// attach ONLY those characters' photos so absent people never leak into the
// render. Unmatched names fall back to the full set.
function buildBoardRefs(
  ctx: RefContext,
  presentNames?: string[],
  options?: { includeFinishedDish?: boolean; includeIngredients?: boolean }
): {
  images: { base64: string; mimeType?: string; label?: string }[];
  descriptors: RefDescriptor[];
} {
  const images: { base64: string; mimeType?: string; label?: string }[] = [];
  const descriptors: RefDescriptor[] = [];
  // An explicitly EMPTY cast list means NOBODY is on screen (hands-only cooking
  // clips) — attach no face photos there; fall back to all uploads only when
  // the cast field is missing entirely (legacy segments).
  const castIsExplicitlyEmpty =
    Array.isArray(presentNames) &&
    presentNames.filter((n) => (n ?? "").trim()).length === 0;
  if (ctx.characterRefs.length > 0 && !castIsExplicitlyEmpty) {
    // Bind every supplied photo to the exact named person. When a segment has
    // an explicit cast, attach only the present characters' uploaded views.
    const wanted = (presentNames ?? [])
      .map((n) => (n ?? "").trim().toLowerCase())
      .filter(Boolean);
    const filtered =
      wanted.length > 0
        ? ctx.characterRefs.filter((c) => wanted.includes(c.name.trim().toLowerCase()))
        : ctx.characterRefs;
    // An explicit scene cast is authoritative. If a name does not match, attach
    // no character photo rather than leaking every uploaded person into Veo.
    const pool = wanted.length > 0 ? filtered : ctx.characterRefs;
    const reserveProduct =
      !!ctx.productImg && (!ctx.isCooking || options?.includeFinishedDish !== false);
    // Reserve the remaining slots for the location/product references, then
    // keep both uploaded angles when the user supplied them. Never synthesize
    // a missing profile or let a generated anchor replace a supplied photo.
    const characterSlotLimit = Math.max(
      1,
      MAX_BOARD_REFS - ctx.bgRefs.length - Number(reserveProduct)
    );
    const grouped = new Map<string, (typeof pool)[number][]>();
    for (const reference of pool) {
      const key = reference.name.trim().toLowerCase();
      const group = grouped.get(key) ?? [];
      group.push(reference);
      grouped.set(key, group);
    }
    const groupedRefs = [...grouped.values()];
    // Round-robin the first/front view so every visible named character gets
    // one identity binding before any secondary angle consumes the remaining
    // board slots. This prevents a location/product reference from crowding
    // the third character out of a multi-cast shot.
    const fronts = groupedRefs
      .map((group) => group.find((reference) => reference.view === "front"))
      .filter((reference): reference is (typeof pool)[number] => !!reference);
    const secondary = groupedRefs.flatMap((group) =>
      group.filter((reference) => reference.view !== "front")
    );
    const orderedPool = [...fronts, ...secondary];
    let characterSlotsUsed = 0;
    for (const c of orderedPool) {
      if (characterSlotsUsed + 1 > characterSlotLimit) break;
      images.push({
        base64: c.img,
        mimeType: "image/jpeg",
        label: `HIGHEST-PRIORITY USER MENU REFERENCE — CHARACTER "${c.name}". This named image is the sole appearance authority for ${c.name}.`,
      });
      descriptors.push({
        role: "character",
        name: c.name,
        description: c.desc,
        view: c.view,
      });
      characterSlotsUsed += 1;
    }
  } else if (ctx.faceImg && !castIsExplicitlyEmpty) {
    images.push({
      base64: ctx.faceImg,
      mimeType: "image/jpeg",
      label: "HIGHEST-PRIORITY USER MENU REFERENCE — MAIN CHARACTER FRONT PORTRAIT.",
    });
    descriptors.push({ role: "face" });
  }
  if (ctx.bgRefs.length > 0) {
    // Feed every uploaded LOCATION reference (up to 2). Two images can be two
    // ANGLES of one room (same group name) or two DIFFERENT rooms (different
    // names) — label each accordingly so the model rebuilds real sets instead
    // of guessing. Common instruction for all: read the space as a real 3D
    // room and reason about it from ANY camera direction (including the
    // reverse/opposite angle of the one shown) so every panel — wherever the
    // camera sits — stays consistent with this same place.
    const distinctNames = new Set(ctx.bgRefs.map((b) => b.name.trim().toLowerCase()));
    const multiplePlaces = distinctNames.size > 1;
    // Neutral vocabulary: the place may be an INDOOR room OR an OUTDOOR scene
    // (street, park, beach, mountain, field…). Describe landmarks/boundaries,
    // not "walls/furniture", so the same rule fits either.
    const spatial =
      "Treat it as a real 3D place — indoor or outdoor. Infer its full spatial layout, including the reverse/opposite viewpoint not directly shown, and keep every panel consistent with this same place: same overall geometry and depth, the relative position of every landmark (furniture, structures, trees, buildings, terrain, water), its boundaries (walls, fences, tree lines or horizon), colours, materials, and the direction + quality of light. Do NOT invent a different place.";
    for (const b of ctx.bgRefs) {
      if (images.length >= MAX_BOARD_REFS) break;
      const which = multiplePlaces
        ? `LOCATION "${b.name}"`
        : b.angleTotal > 1
          ? `LOCATION "${b.name}" — ANGLE ${b.angle} OF ${b.angleTotal} OF THE SAME PLACE (combine angles into one scene)`
          : `LOCATION "${b.name}"`;
      images.push({
        base64: b.img,
        mimeType: "image/jpeg",
        label: `HIGHEST-PRIORITY USER MENU REFERENCE — ${which}. ${spatial}`,
      });
    }
    descriptors.push({ role: "setting", description: ctx.bgDesc });
  }
  if (
    ctx.productImg &&
    images.length < MAX_BOARD_REFS &&
    (!ctx.isCooking || options?.includeFinishedDish !== false)
  ) {
    images.push({
      base64: ctx.productImg,
      mimeType: "image/jpeg",
      label: ctx.isCooking
        ? "HIGHEST-PRIORITY USER REFERENCE — FINISHED DISH. Preserve the real bowl/plate, food geometry, sauce, toppings, texture and steam. This is food, not packaging or branding."
        : "HIGHEST-PRIORITY USER MENU REFERENCE — PRODUCT. Preserve its exact design and branding.",
    });
    descriptors.push({
      role: ctx.isCooking ? "dish" : "product",
      description: ctx.productDesc,
    });
  }
  for (const ingredient of ctx.ingredientRefs) {
    if (ctx.isCooking && options?.includeIngredients === false) break;
    if (images.length >= MAX_BOARD_REFS) break;
    images.push({
      base64: ingredient.img,
      mimeType: "image/jpeg",
      label: ctx.isCooking
        ? `USER FOOD INGREDIENT REFERENCE — "${ingredient.name}". Preserve only visible food colour, shape, cut/state, moisture and texture; use it only when the current recipe step calls for it.`
        : `USER AUXILIARY OBJECT / COMPONENT REFERENCE — "${ingredient.name}". Preserve its visible physical form, material, colour, proportions and parts; use it only when the scene explicitly calls for this named object/component. It is NOT food and must never trigger cooking imagery.`,
    });
    descriptors.push({
      role: ctx.isCooking ? "ingredient" : "component",
      description: ingredient.desc,
    });
  }
  return { images, descriptors };
}

// ─── Phase 1: script + prompts (no images) ────────────────────────────────

/** Schema 4.0 exposes a compact per-boundary continuity_mode while keeping the
 * richer transition_in object as the single authority. Never let them drift. */
function synchronizeContinuityContracts(
  breakdown: StoryboardGenerationOutput
): void {
  if (breakdown.context_ir?.segment_contract_version === "1.0") {
    breakdown.schema_version = "4.0";
  }
  for (const segment of breakdown.segments) {
    if (segment.transition_in) {
      segment.continuity_mode = segment.transition_in.mode;
    }
  }
}

/**
 * Re-apply the existing deterministic guards after a Layer-C segment batch is
 * merged. The repair model is never trusted to own cast, dialogue, topology or
 * uploaded-reference policy.
 */
function normalizeRepairCandidate(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput,
  analysis: StoryboardAnalysis,
  sourceScript?: string | null
): void {
  enforceMenuCharacterContract(input, breakdown, analysis);
  sanitizeUploadedCharacterSceneText(input, breakdown);
  normalizeDialogue(breakdown, sourceScript ?? undefined);
  enforceAnonymousNarrationContract(input, breakdown);
  enforceProductShootContract(resolveInputProductShoot(input), breakdown);
  enforceProductPlacements(input.product_placements, breakdown);
  if (input.cute_kids) labelCuteKidsPosts(breakdown.social_posts, input.cute_kids);
  if (input.family_drama) labelFamilyDramaPosts(breakdown.social_posts);
  if (input.office_drama) labelOfficeDramaPosts(breakdown.social_posts);
  if (input.quote_story) labelQuoteStoryPosts(breakdown.social_posts);
  if (input.product_story) labelProductStoryPosts(breakdown.social_posts, input.product_story);
  enforceCuteKidsVoices(input, breakdown);
  bindOnScreenSpeakersToCameraBeats(breakdown);
  enforceSingleDialogueClock(breakdown);
  enforceSceneCastContract(breakdown);
  sanitizeContinuityNotes(breakdown);
  enforceCookingContract(input, breakdown);
  enforceSpatialTopology(breakdown);
  synchronizeContinuityContracts(breakdown);
  normalizeSegmentAudioAuthority(breakdown);
  normalizeProductionContracts(breakdown);
  normalizeBreakdownBlueprints(breakdown, ledgerPropNames(breakdown));
  normalizeBeatCameraFields(breakdown);
  enforceChildSafeWording(input, breakdown);

  for (const segment of breakdown.segments) {
    if (segment.motion_prompt) {
      segment.motion_prompt = makeVeoSafe(segment.motion_prompt);
    }
    if (segment.first_frame_prompt) {
      segment.first_frame_prompt = makeVeoSafe(segment.first_frame_prompt);
    }
  }

  const hasRefImages =
    (input.character_images?.length ?? 0) > 0 ||
    (input.product_images?.length ?? 0) > 0;
  if (hasRefImages) {
    for (const segment of breakdown.segments) {
      if (segment.motion_prompt) {
        segment.motion_prompt = stripHexCodes(segment.motion_prompt);
      }
      if (segment.first_frame_prompt) {
        segment.first_frame_prompt = stripHexCodes(segment.first_frame_prompt);
      }
    }
  }
}

/**
 * Compose the free Layer-A source check with Layer-B checks over the exact
 * Nano Banana/Veo prompts that would be exported. No network/render call.
 */
function validatePreRenderGates(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput
): SemanticValidationReport {
  const semantic = validateStoryboardSemantics(breakdown);
  const findings = [...semantic.findings];

  try {
    const manifestCharacterRepresentation = resolveCreativeRoute(input).effective_character_representation;
    const speechContract = buildSpeechManifestContract(input);
    const veoJson = buildVeoJson(breakdown, {
      aspectRatio: input.aspect_ratio ?? "9:16",
      dialogueLanguage:
        input.dialogue_language ??
        breakdown.context_ir?.layers.audio_validation.language ??
        "the locked project language",
      narratorVoiceStyle: input.narrator_voice_style,
      musicEnabled: input.music_enabled,
      ambienceEnabled: input.ambience_enabled,
      foleyEnabled: input.foley_enabled,
      ambientAudio: genreAmbientAudio(input.genre, input.video_goal),
      hasLocationRef: (input.background_images?.length ?? 0) > 0,
      characterReferenceNames: (input.character_images ?? [])
        .filter(
          (character) =>
            (character.images?.length ?? 0) > 0 ||
            character.isReference === true
        )
        .map((character) => character.name),
      characterRepresentation: manifestCharacterRepresentation,
      speechMode: speechContract.mode,
      anonymousCharacters: speechContract.anonymous_characters,
    });
    const veoClips = Array.isArray(
      (veoJson as { clips?: unknown[] }).clips
    )
      ? (veoJson as { clips: Array<Record<string, unknown>> }).clips
      : [];
    const manifest = buildNanoFlowManifest(breakdown, {
      aspectRatio: input.aspect_ratio ?? "9:16",
      thumbnailAspectRatio: input.thumbnail_aspect_ratio,
      // Legacy board mode only (clean keyframe mode ignores it): honor a stored
      // beats_per_segment when an older project still carries one.
      beatsPerSegment: input.beats_per_segment,
      // Frame-mode policy: genre + directing profile pick the default start vs
      // start_end (2-frame) mode per shot; each shot is then refined by its
      // transform score. §6.2.
      genre: input.genre,
      directingProfile: input.directing_profile,
      dialogueLanguage:
        input.dialogue_language ??
        breakdown.context_ir?.layers.audio_validation.language ??
        "the locked project language",
      speechContract,
      // Selected video style → lock the manifest (board + video) to that medium.
      characterRepresentation: manifestCharacterRepresentation,
      characterStylePrompt: characterWorldStylePrompt(manifestCharacterRepresentation),
      anonymousNarration:
        input.anonymous_characters ?? input.anonymous_narration === true,
      veoClips,
      productNames: (input.product_images ?? []).map((product) => product.name),
      productReferences:
        input.product_ir?.review_status === "approved" || input.product_shoot?.presence || placementItems(input.product_placements).length
          ? input.product_images
          : undefined,
      productPlacements: input.product_placements,
      // Embed each uploaded character frontal photo so the extension auto-loads
      // it (no manual per-image attach). No photo ⇒ a null slot as before.
      characterReferences: input.character_images,
      affiliateProductIR: input.product_ir,
      affiliateDisclosure: input.affiliate_disclosure,
      // Cách 1 — embed uploaded location photos into the manifest per shot.
      locationSets: input.location_mode === "upload" ? input.location_sets : undefined,
    });
    // Replace the source-only seed with the unified export view: source,
    // ProductionState physical findings and compiled image/video/manifest checks.
    findings.splice(0, findings.length, ...validateExportReadiness(breakdown, manifest).findings);
    const promptPackage = buildStoryboardPromptPackage(breakdown, {
      aspectRatio: input.aspect_ratio ?? "9:16",
      veoClips,
    });
    for (const message of validateStoryboardPromptPackage(promptPackage)) {
      const clipNumber = message.match(/^CLIP_(\d+)/)?.[1];
      findings.push({
        code: "PKG-001",
        severity: "high",
        scope: clipNumber ? "segment" : "project",
        ...(clipNumber
          ? { segment_number: Number.parseInt(clipNumber, 10) }
          : {}),
        message: `Storyboard prompt package is inconsistent: ${message}`,
      });
    }
  } catch (error) {
    findings.push({
      code: "PROMPT-000",
      severity: "high",
      scope: "project",
      message: "Compiled Nano Banana/Veo prompts could not be validated.",
      evidence: error instanceof Error ? error.message : String(error),
    });
  }

  return buildReport(findings, "pre-render Layer A+B gate");
}

interface PreRenderLayerCResult {
  breakdown: StoryboardGenerationOutput;
  report: SemanticValidationReport;
  status: StoryboardRepairStatus;
  repairRounds: number;
  criticAudits: number;
  repairedSegmentNumbers: number[];
  repairedCharacterNames: string[];
}

// ── Token-safety + non-blocking preview ─────────────────────────────────────
// The paid Lớp C critic + auto-repair loop below fired multiple LLM calls per
// segment on EVERY generation (đốt token) and hard-blocked the WHOLE export on
// any single Critical/High. It is now OFF by default: validation stays free and
// deterministic (validatePreRenderGates), report-only at generation time, so the
// user always gets the preview. The separate client Export Readiness gate locks
// JSON/PUSH/ZIP until explicit targeted repair makes it clean. Set
// STORYBOARD_LLM_REPAIR=1 only to restore the old paid generation-time loop.
const LLM_REPAIR_ENABLED = process.env.STORYBOARD_LLM_REPAIR === "1";

/** Non-blocking flag: list the scenes still carrying a Critical/High finding so
 * the UI can mark them + offer a per-scene "Tạo lại", without blocking the rest
 * of the export or spending a single API call. */
function flagUnresolvedScenes(
  report: SemanticValidationReport,
  warnings: string[]
): void {
  const bad = [
    ...new Set(
      report.findings
        .filter((f) => f.severity === "critical" || f.severity === "high")
        .map((f) => f.segment_number)
        .filter((n): n is number => typeof n === "number")
    ),
  ].sort((a, b) => a - b);
  warnings.push(
    (bad.length
      ? `⚠️ Còn lỗi ở cảnh ${bad.join(", ")}`
      : "⚠️ Còn vài cảnh cần xem lại") +
      " — preview vẫn hiển thị; export sẽ mở sau khi bạn sửa RIÊNG cảnh đó và validator xác nhận sạch."
  );
}

/** Run a content normalisation/validation step that MAY throw. On failure, record
 * a NON-BLOCKING warning and continue — a single scene's defect must never abort
 * the whole project (user's explicit request: "ra bản preview + báo scene nào
 * lỗi, đừng chặn"). Genuine infrastructure failures (API/quota/context lock) are
 * handled separately and still stop, so only CONTENT checks are softened here. */
function softStep(label: string, warnings: string[], step: () => void): void {
  try {
    step();
  } catch (e) {
    warnings.push(
      `⚠️ ${label}: ${e instanceof Error ? e.message : String(e)} — đã bỏ qua để ` +
        "vẫn xuất bản xem; xem lại/chạy lại cảnh liên quan trong trình chỉnh sửa."
    );
  }
}

/**
 * Full Lớp C: deterministic A+B → semantic critic → targeted repair → repeat.
 * A maximum of two mutation rounds means the critic runs at most three audits
 * (before repair and once after each repair) and can never loop indefinitely.
 */
async function runPreRenderLayerC(params: {
  input: StoryboardGenerationInput;
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  provider: AIProvider;
  deadlineMs: number;
  sourceScript?: string | null;
}): Promise<PreRenderLayerCResult> {
  let breakdown = params.breakdown;
  let repairRounds = 0;
  let criticAudits = 0;
  const repairedSegments = new Set<number>();
  const repairedCharacters = new Set<string>();

  // Deterministic A+B always reruns. Only the paid semantic critic is skipped,
  // and only when the exact normalized storyboard fingerprint is unchanged.
  const cachedPreflight = validatePreRenderGates(params.input, breakdown);
  if (cachedPreflight.ok && hasCurrentValidationCache(breakdown)) {
    return {
      breakdown,
      report: cachedPreflight,
      status: "clean",
      repairRounds: 0,
      criticAudits: 0,
      repairedSegmentNumbers: [],
      repairedCharacterNames: [],
    };
  }

  const remember = (result: {
    rounds: number;
    repaired_segment_numbers: number[];
    repaired_character_names: string[];
  }) => {
    repairRounds += result.rounds;
    result.repaired_segment_numbers.forEach((number) =>
      repairedSegments.add(number)
    );
    result.repaired_character_names.forEach((name) =>
      repairedCharacters.add(name)
    );
  };
  const remoteRepair = async (
    candidate: StoryboardGenerationOutput,
    request: {
      round: number;
      target_segment_numbers: number[];
      target_character_names: string[];
      findings: Parameters<typeof repairStoryboardSegments>[0]["findings"];
    }
  ) =>
    repairStoryboardSegments({
      input: params.input,
      breakdown: candidate,
      segmentNumbers: request.target_segment_numbers,
      characterNames: request.target_character_names,
      findings: request.findings,
      round: repairRounds + request.round,
      provider: params.provider,
      timing: {
        deadlineMs: params.deadlineMs,
        maxAttempts: 2,
      },
    });
  const normalize = (candidate: StoryboardGenerationOutput) =>
    normalizeRepairCandidate(
      params.input,
      candidate,
      params.analysis,
      params.sourceScript
    );

  for (let audit = 1; audit <= 3; audit++) {
    // Deterministic gates are free and always get first chance to target an
    // obvious defect before the semantic critic spends a call.
    const deterministic = await runStoryboardRepairLoop({
      breakdown,
      maxRounds: Math.max(0, 2 - repairRounds),
      validate: (candidate) =>
        validatePreRenderGates(params.input, candidate),
      repair: remoteRepair,
      afterMerge: normalize,
    });
    remember(deterministic);
    breakdown = deterministic.breakdown;
    if (!deterministic.report.ok) {
      return {
        breakdown,
        report: deterministic.report,
        status: deterministic.status,
        repairRounds,
        criticAudits,
        repairedSegmentNumbers: [...repairedSegments].sort((a, b) => a - b),
        repairedCharacterNames: [...repairedCharacters].sort(),
      };
    }

    const critic = await critiqueStoryboard({
      input: params.input,
      breakdown,
      round: audit,
      provider: params.provider,
      timing: {
        deadlineMs: params.deadlineMs,
        maxAttempts: 2,
      },
    });
    criticAudits += 1;
    if (critic.ok) {
      stampValidationCache(breakdown);
      return {
        breakdown,
        report: buildReport(
          [...deterministic.report.findings, ...critic.findings],
          "pre-render A+B+C gate"
        ),
        status: "clean",
        repairRounds,
        criticAudits,
        repairedSegmentNumbers: [...repairedSegments].sort((a, b) => a - b),
        repairedCharacterNames: [...repairedCharacters].sort(),
      };
    }

    if (repairRounds >= 2 || audit === 3) {
      return {
        breakdown,
        report: critic,
        status: "exhausted",
        repairRounds,
        criticAudits,
        repairedSegmentNumbers: [...repairedSegments].sort((a, b) => a - b),
        repairedCharacterNames: [...repairedCharacters].sort(),
      };
    }

    // Feed the critic report into one targeted mutation batch. After the merge,
    // switch validation back to deterministic A+B; the next outer audit asks a
    // fresh critic instead of trusting stale findings.
    let merged = false;
    const criticRepair = await runStoryboardRepairLoop({
      breakdown,
      maxRounds: 1,
      validate: (candidate) =>
        merged
          ? validatePreRenderGates(params.input, candidate)
          : buildReport(
              [
                ...validatePreRenderGates(params.input, candidate).findings,
                ...critic.findings,
              ],
              "pre-render A+B+C gate"
            ),
      repair: remoteRepair,
      afterMerge: async (candidate) => {
        normalize(candidate);
        merged = true;
      },
    });
    remember(criticRepair);
    breakdown = criticRepair.breakdown;
    if (
      criticRepair.status === "unrepairable" ||
      criticRepair.status === "no_progress"
    ) {
      return {
        breakdown,
        report: criticRepair.report,
        status: criticRepair.status,
        repairRounds,
        criticAudits,
        repairedSegmentNumbers: [...repairedSegments].sort((a, b) => a - b),
        repairedCharacterNames: [...repairedCharacters].sort(),
      };
    }
  }

  return {
    breakdown,
    report: validatePreRenderGates(params.input, breakdown),
    status: "exhausted",
    repairRounds,
    criticAudits,
    repairedSegmentNumbers: [...repairedSegments].sort((a, b) => a - b),
    repairedCharacterNames: [...repairedCharacters].sort(),
  };
}

/**
 * Plan phase A output — the paid AI work done before the storyboard JSON
 * (image analysis, script, locked Context IR). Small, text only.
 */
export interface StoryboardPlanPrep {
  analysis: StoryboardAnalysis;
  sourceScript: string | null;
  sourceScriptRevision?: StoryboardGenerationInput["source_script_revision"];
  resolvedContext: NonNullable<StoryboardGenerationInput["resolved_context"]>;
  warnings: string[];
}

/** Server-side input guards shared by both plan phases (deterministic). */
function normalizePlanInput(input: StoryboardGenerationInput): StoryboardGenerationInput {
  // Defense in depth: specialist Cooking data is legal only behind the exact
  // genre router, never merely because a stale goal/state contains cooking.
  if (input.genre !== "cooking") {
    input = { ...input, cooking_recipe: undefined, cooking_style: undefined };
  } else if (["nature_asmr", "kitchen_asmr", "pov_hands"].includes(input.cooking_style ?? "")) {
    // Hands/POV ASMR never needs a face identity. Drop face payloads before
    // Vision so they cannot add latency or lure image generation into showing
    // a presenter. This is a server-side guarantee, not only a UI convention.
    input = {
      ...input,
      character_images: undefined,
      character_descriptions: undefined,
      main_character: undefined,
    };
  }
  // Product shoot without people (product only / hands only): never send face
  // identities, never write on-camera dialogue — what the user meant as spoken
  // words becomes an off-screen narrator voice-over (or stays wordless when
  // both speech channels are off).
  // "Bé cưng viral": the client config is clamped to known values; anything
  // unknown is dropped.
  // A picked parenting lesson is taken from the library (the client sends a snapshot).
  if (input.cute_kids) input = { ...input, cute_kids: normalizeCuteKids(withLibraryScene(withLibraryLesson(input.cute_kids))) };
  // "Chuyện nhà": the family drama config is clamped; a picked lesson comes from the library.
  if (input.family_drama) input = { ...input, family_drama: normalizeFamilyDrama(withLibraryFamilyLesson(input.family_drama)) };
  // "Chuyện công sở": the workplace drama config is clamped; a picked case comes from the library.
  if (input.office_drama) input = { ...input, office_drama: normalizeOfficeDrama(withLibraryOfficeLesson(input.office_drama)) };
  // "Lời xưa – Chuyện nay": the config is clamped; a picked saying always comes from the library (its source and wording).
  if (input.quote_story) input = { ...input, quote_story: normalizeQuoteStory(withLibraryQuote(input.quote_story)) };
  // "Câu chuyện sản phẩm": the config is clamped (approved facts, angle, template, 2–8 clips).
  if (input.product_story) input = { ...input, product_story: normalizeProductStory(input.product_story) };
  const shootPresence = resolveInputProductShoot(input)?.presence;
  if (shootPresence === "product_only" || shootPresence === "hands_only") {
    const narrate = input.voice_over_enabled === true || input.character_dialogue_enabled !== false;
    input = {
      ...input,
      character_images: undefined,
      character_descriptions: undefined,
      main_character: undefined,
      character_representation: "none",
      character_dialogue_enabled: false,
      voice_over_enabled: narrate,
    };
  }
  return input;
}

function invalidPlanInput(input: StoryboardGenerationInput): string | null {
  const inputGate = validateStoryboardInput(input);
  return inputGate.ok
    ? null
    : "Dữ liệu đầu vào chưa hợp lệ nên đã dừng trước mọi lời gọi AI.\n" +
        formatSemanticReport(inputGate);
}

function friendlyPlanError(err: unknown): string {
  const raw = err instanceof Error ? err.message : "AI generation failed";
  // In production Next.js hides the real message behind a generic
  // "Server Components render" digest — show a clear, actionable message.
  const friendly = isAiBillingError(err)
    ? "Tài khoản OpenAI đã hết credit hoặc đã chạm giới hạn chi tiêu. Hệ thống đã dừng ngay tại lời gọi bị từ chối, không retry và không chuyển sang bước AI tiếp theo. Hãy nạp credit hoặc tăng giới hạn Billing/Project rồi thử lại."
    : /time budget|server timeout/i.test(raw)
    ? "AI phản hồi quá lâu nên hệ thống đã dừng an toàn trước giới hạn Vercel. JSON và cấu trúc storyboard không bị chuyển sang định dạng khác; vui lòng bấm Tạo Storyboard lại."
    : /aborted due to timeout|timed out/i.test(raw)
      ? "Nhà cung cấp AI không trả lời trong thời gian cho phép. Đây không phải lỗi giới hạn 300 giây của Vercel; vui lòng thử lại, hệ thống sẽ tiếp tục giữ nguyên cấu trúc JSON storyboard."
    : /server components render|digest/i.test(raw)
      ? "Máy chủ gặp lỗi tạm thời khi tạo kịch bản (có thể do AI quá tải hoặc ảnh quá lớn). Vui lòng bấm Tạo Storyboard lại sau vài giây."
      : `Tạo kịch bản thất bại: ${raw}`;
  // Name the step that ran out of time so a report pinpoints it.
  return /time budget|server timeout|timed out|aborted due to timeout/i.test(raw)
    ? `${friendly} (Chi tiết: ${raw.slice(0, 220)})`
    : friendly;
}

// GENERAL TWO-STAGE PIPELINE, run as TWO requests so each gets its own
// Vercel time budget (GPT-6.1 Sol reasons before answering; script + Context
// IR + storyboard JSON no longer fit one 270 s window):
//   phase A (prepareStoryboardPlan) — image analysis, creative script,
//     locked Context IR;
//   phase B (buildStoryboardPlan) — storyboard JSON + deterministic guards.
async function runPlanPrep(
  input: StoryboardGenerationInput,
  provider: AIProvider,
  deadlineMs: number,
  warnings: string[]
): Promise<StoryboardPlanPrep> {
  const analysis = await runAnalysis(input, provider, warnings);
  const enhanced = enhanceInput(input, analysis);

  // GENERAL TWO-STAGE PIPELINE:
  //   Stage 1 — the SCRIPT (creative text) is written by input.script_provider
  //     (default Claude Opus 4.8), which is the strongest at Vietnamese
  //     numerology/health scripts.
  //   Stage 2 — the technical shot/keyframe plan is built by the main provider
  //     from either the menu-preserved original or Stage-1 creative revision.
  //   Images always stay on Nano Banana.
  // If Stage 1's model is unavailable (e.g. ANTHROPIC_API_KEY not set), we skip
  // the script and let Stage 2 write directly. If Stage 2 fails but we have a
  // script, we fall back to building the storyboard with the script model.
  // Cooking deliberately bypasses the generic creative-script + giant JSON
  // path. Recipe IR already is the approved script source; the model returns
  // only a small scene plan and deterministic code compiles compatibility
  // fields/laws. Other genres keep the established two-stage flow.
  const compiledCooking =
    enhanced.genre === "cooking" && !!enhanced.cooking_recipe;
  const scriptProvider = input.script_provider ?? provider;

  const pastedScript = compiledCooking
    ? null
    : approvedScriptFromStoryIdea(enhanced.story_idea);
  // Backward compatibility: old callers that do not send script_treatment
  // retain the original zero-cost verbatim path. The app now exposes an
  // explicit "polish" choice which deliberately runs the scriptwriter once.
  let sourceScript: string | null =
    pastedScript && input.script_treatment !== "polish" ? pastedScript : null;
  let sourceScriptRevision: StoryboardGenerationInput["source_script_revision"] =
    sourceScript ? "user_verbatim" : undefined;
  if (sourceScript) {
    warnings.push(
      "Đã nhận diện nội dung nhập là kịch bản hoàn chỉnh và dùng trực tiếp; không gọi API viết lại kịch bản."
    );
  } else if (pastedScript && input.script_treatment === "polish") {
    warnings.push(
      "Đã nhận diện kịch bản hoàn chỉnh và chuyển qua biên tập nâng cấp hook 30 giây, hành động, biểu cảm và lời thoại; giữ nguyên cốt truyện, đạo cụ, quan hệ và thông điệp kết."
    );
  }
  // Always run a dedicated creative SCRIPT stage (except cooking, which uses
  // its own Recipe-IR path). The script writer's dialogue-density rules
  // (PACING AUDIT + natural dramatic exchanges, without a creative word cap)
  // ONLY runs in this stage — a single storyboard call
  // that also improvises the story produces thin, one-line-per-clip dialogue.
  // On OpenAI the script is written by GPT-6.1 Sol and the storyboard JSON
  // by GPT-6 Luna (src/lib/ai/openai-models.ts).
  if (!compiledCooking && !sourceScript) {
    // Script fallback chain — NEVER Claude (this deployment has no Anthropic
    // credit): if the chosen writer fails, try the other OpenAI/Gemini writer.
    const scriptChain: AIProvider[] = [
      scriptProvider,
      ...(["openai", "gemini"] as AIProvider[]).filter(
        (p) => p !== scriptProvider && p !== provider
      ),
    ];
    for (const [chainIndex, sp] of scriptChain.entries()) {
      if (deadlineMs - Date.now() < MIN_PROVIDER_FALLBACK_BUDGET_MS) break;
      try {
        sourceScript = await generateScript(enhanced, sp, {
          deadlineMs,
          maxAttempts: chainIndex === 0 ? 2 : 1,
        });
        sourceScriptRevision =
          pastedScript && input.script_treatment === "polish"
            ? "editorial_revision"
            : "generated_script";
        if (chainIndex > 0) {
          warnings.push(
            `Kịch bản do ${sp} viết thay vì ${scriptProvider} (model chính không phản hồi).`
          );
        }
        if (pastedScript && input.script_treatment === "polish") {
          warnings.push(
            `Đã biên tập kịch bản bằng ${sp}; bản đã biên tập trở thành nguồn thoại/hành động duy nhất cho storyboard.`
          );
        }
        break;
      } catch (e) {
        if (shouldAbortAiPipeline(e)) throw e;
        warnings.push(
          `Không viết được kịch bản bằng ${sp}. (${e instanceof Error ? e.message : String(e)})`
        );
      }
    }
    if (!sourceScript) {
      warnings.push(`${provider} sẽ tự viết kịch bản luôn ở bước dựng storyboard.`);
    }
  }

  const stage2Input = sourceScript
    ? { ...enhanced, source_script: sourceScript, source_script_revision: sourceScriptRevision }
    : enhanced;

  // Stage 1.5: analyse the approved script/brief into the canonical neutral
  // 10-layer Context IR. New generation fails closed here: continuing without
  // location/transition/state authorities would spend more API credit on a
  // storyboard that cannot pass the export gate.
  try {
    const resolvedContext = await analyzeVideoContext(stage2Input, provider, {
      deadlineMs,
      maxAttempts: 2,
    });
    // Context analysis deliberately returns "resolved". This server boundary
    // is the single deterministic owner that promotes the reviewed payload to
    // "locked"; no downstream scene may reopen or reinterpret it.
    const sanitizedContext = {
      ...sanitizeUploadedCharacterContext(input, resolvedContext),
      state: "locked" as const,
      production_profile: lockGenreProductionProfile(stage2Input),
    };
    const contextGate = validateResolvedVideoContext(
      sanitizedContext,
      stage2Input
    );
    if (!contextGate.ok) {
      throw new Error(
        `Context IR không đạt khóa deterministic nên đã dừng trước API tạo storyboard.\n${formatSemanticReport(contextGate)}`
      );
    }
    return { analysis, sourceScript, sourceScriptRevision, resolvedContext: sanitizedContext, warnings };
  } catch (e) {
    throw new Error(
      `Không khóa được Context IR 10 tầng nên đã dừng trước bước tạo storyboard; không gọi API tạo lại hoặc tiếp tục bằng dữ liệu thiếu khóa. (${e instanceof Error ? e.message : String(e)})`
    );
  }
}

async function runPlanBuild(
  input: StoryboardGenerationInput,
  provider: AIProvider,
  prep: StoryboardPlanPrep,
  deadlineMs: number,
  warnings: string[]
): Promise<ActionResult<StoryboardPlan>> {
  const analysis = prep.analysis;
  const enhanced = enhanceInput(input, analysis);
  const compiledCooking =
    enhanced.genre === "cooking" && !!enhanced.cooking_recipe;
  const scriptProvider = input.script_provider ?? provider;
  const sourceScript = prep.sourceScript;
  const stage2Input = sourceScript
    ? { ...enhanced, source_script: sourceScript, source_script_revision: prep.sourceScriptRevision }
    : enhanced;
  // The locked context travels through the browser between the two requests:
  // re-apply the server-side sanitising and lock, and re-run the deterministic
  // gate before any paid storyboard call.
  const sanitizedContext = {
    ...sanitizeUploadedCharacterContext(input, prep.resolvedContext),
    state: "locked" as const,
    production_profile: lockGenreProductionProfile(stage2Input),
  };
  const contextGate = validateResolvedVideoContext(sanitizedContext, stage2Input);
  if (!contextGate.ok) {
    throw new Error(
      `Context IR không đạt khóa deterministic nên đã dừng trước API tạo storyboard.\n${formatSemanticReport(contextGate)}`
    );
  }
  const contextBoundInput: StoryboardGenerationInput = {
    ...stage2Input,
    resolved_context: sanitizedContext,
  };
  // Long video (> 8 clips, e.g. a 2–3 minute family drama): this request writes
  // the first part with every global lock of the whole story; the browser then
  // calls extendStoryboardPlan for the next parts (each with its own budget).
  const longTotal = compiledCooking ? 0 : longVideoTotal(stage2Input);
  const partInput: StoryboardGenerationInput = longTotal
    ? { ...contextBoundInput, segment_count: LONG_FIRST_PART, long_video_total: longTotal }
    : contextBoundInput;

  let breakdown: StoryboardGenerationOutput;
  let activeStoryboardProvider = provider;
  if (compiledCooking) {
    const compactPlan = await generateCompactCookingScenePlan(
      contextBoundInput,
      provider
    );
    breakdown = compileCookingStoryboard(contextBoundInput, compactPlan);
  } else {
    try {
      // Stage 2: main provider expands the approved script into storyboard JSON.
      breakdown = await generateStoryboardBreakdown(partInput, provider, {
        deadlineMs,
      });
    } catch (e) {
      if (shouldAbortAiPipeline(e)) throw e;
      // Stage 2 failed (usually a provider timeout). ALWAYS give it one
      // bounded rescue attempt on a DIFFERENT provider — retrying the same
      // stalled provider tends to time out again, while the other one
      // usually completes. Prefer the script model (it already knows the
      // story); otherwise flip gemini↔openai.
      // NEVER fall back to Claude: this deployment has no Anthropic credit and
      // the text pipeline standardises on OpenAI (with Gemini as the only
      // alternate). A Claude rescue here is what surfaced the misleading
      // "credit balance is too low" error even after switching to OpenAI.
      const fallbackProvider: AIProvider =
        scriptProvider !== provider && scriptProvider !== "claude"
          ? scriptProvider
          : provider === "gemini"
            ? "openai"
            : "gemini";
      const remainingMs = deadlineMs - Date.now();
      if (remainingMs < MIN_PROVIDER_FALLBACK_BUDGET_MS) {
        throw new Error(
          `Storyboard JSON could not be completed within the safe request budget; ` +
            `stopped before the Vercel server timeout. Please retry storyboard generation.`
        );
      }
      warnings.push(
        `${provider} không dựng được storyboard — đã tự chuyển sang ${fallbackProvider} dựng tiếp. (${e instanceof Error ? e.message : String(e)})`
      );
      breakdown = await generateStoryboardBreakdown(partInput, fallbackProvider, {
        deadlineMs,
        maxAttempts: 1,
      });
      activeStoryboardProvider = fallbackProvider;
    }
  }

  // Defensive: the model can occasionally return JSON missing whole sections.
  // Guard so a malformed breakdown returns a clean error instead of throwing
  // an unhandled exception ("An error occurred in the Server Components render").
  if (!Array.isArray(breakdown.segments) || breakdown.segments.length === 0) {
    return { success: false, error: "AI không trả về cảnh nào. Vui lòng thử lại." };
  }
  enforceAffiliateDeliveryDuration(input, breakdown);
  if (longTotal) {
    breakdown = mergeLongVideoPart(breakdown, [], 1, 0, longTotal);
    warnings.push(`Video dài ${longTotal} cảnh: đã viết ${breakdown.segments.length}/${longTotal} cảnh, app đang viết tiếp phần còn lại theo từng lượt.`);
  }
  if (!Array.isArray(breakdown.character_locks)) breakdown.character_locks = [];

  // Deterministic post-model guard: menu names/photo groups win over any
  // invented, omitted or renamed cast returned by the storyboard model.
  // NON-BLOCKING content normalisation/validation. Each step may find a defect,
  // but a defect must NEVER abort the whole project — the user always gets the
  // preview + prompts, and a flawed scene is only flagged (per their request:
  // "ra bản preview và báo scene nào lỗi, đừng chặn"). Any throw here (character
  // menu, dialogue clock/wpm, cast, spatial…) becomes a warning via softStep.
  // TẦNG 9 turn-taking + speaker credit still run first so the export is clean.
  softStep("Nhân vật / menu", warnings, () => enforceMenuCharacterContract(input, breakdown, analysis));
  softStep("Làm sạch mô tả nhân vật", warnings, () => sanitizeUploadedCharacterSceneText(input, breakdown));
  softStep("Chuẩn hoá thoại", warnings, () => normalizeDialogue(breakdown, sourceScript));
  softStep("Lời dẫn ẩn danh", warnings, () => enforceAnonymousNarrationContract(input, breakdown));
  softStep("Gắn sản phẩm / trang phục", warnings, () => {
    for (const note of enforceProductPlacements(input.product_placements, breakdown)) warnings.push(note);
  });
  // Realistic AI video of a child: platforms require the AI-content label.
  if (input.cute_kids) labelCuteKidsPosts(breakdown.social_posts, input.cute_kids);
  if (input.family_drama) labelFamilyDramaPosts(breakdown.social_posts);
  if (input.office_drama) labelOfficeDramaPosts(breakdown.social_posts);
  if (input.quote_story) labelQuoteStoryPosts(breakdown.social_posts);
  if (input.product_story) labelProductStoryPosts(breakdown.social_posts, input.product_story);
  softStep("Giọng bé cưng", warnings, () => enforceCuteKidsVoices(input, breakdown));
  softStep("Chế độ quay sản phẩm", warnings, () => {
    for (const note of enforceProductShootContract(resolveInputProductShoot(input), breakdown)) warnings.push(note);
  });
  softStep("Người nói / camera", warnings, () => bindOnScreenSpeakersToCameraBeats(breakdown));
  softStep("Nhịp thoại (wpm)", warnings, () => enforceSingleDialogueClock(breakdown));
  softStep("Cast từng cảnh", warnings, () => enforceSceneCastContract(breakdown));
  softStep("Continuity notes", warnings, () => sanitizeContinuityNotes(breakdown));
  softStep("Cooking", warnings, () => enforceCookingContract(input, breakdown));
  softStep("Bố cục không gian", warnings, () => enforceSpatialTopology(breakdown));
  softStep("Đồng bộ continuity", warnings, () => synchronizeContinuityContracts(breakdown));
  softStep("Âm học theo bối cảnh", warnings, () => normalizeSegmentAudioAuthority(breakdown));
  softStep("Production contracts", warnings, () => normalizeProductionContracts(breakdown));
  softStep("Bản thiết kế bối cảnh", warnings, () => normalizeBreakdownBlueprints(breakdown, ledgerPropNames(breakdown)));
  softStep("Cỡ khung / chuyển động máy", warnings, () => normalizeBeatCameraFields(breakdown));

  const referencedCharacterNames = uploadedCharacterNameSet(input);
  for (const lock of breakdown.character_locks) {
    if (referencedCharacterNames.has(lock.name.trim().toLowerCase())) continue;
    const analyzed = analysis.characterDescriptions[lock.name];
    if (analyzed) {
      lock.signature_features = lock.signature_features
        ? `${lock.signature_features}. From reference: ${analyzed}`
        : analyzed;
    }
  }

  // Neutralise any "replicate the exact real person/face" wording the model
  // baked into the script — Veo/Flow rejects it as harmful (deepfake) content.
  // Keeps the editor's action text and the Veo prompts policy-safe.
  for (const seg of breakdown.segments) {
    if (seg.motion_prompt) seg.motion_prompt = makeVeoSafe(seg.motion_prompt);
    if (seg.first_frame_prompt) seg.first_frame_prompt = makeVeoSafe(seg.first_frame_prompt);
  }

  // PRODUCTION LAWS validation (ported from the GỐC promptValidator): lazy
  // continuity shorthand ("same as before"…) makes Veo drift — surface it.
  for (const seg of breakdown.segments) {
    const violations = findLawViolations(
      `${seg.motion_prompt ?? ""} ${seg.first_frame_prompt ?? ""}`
    );
    if (violations.length > 0) {
      warnings.push(
        `Cảnh ${seg.segment_number}: phát hiện cách viết tắt bị cấm (${violations.join(", ")}) — mô tả phải tự chứa đầy đủ, không tham chiếu cảnh trước. Hãy sửa lại cảnh này trong trình chỉnh sửa.`
      );
    }
  }

  // When the user uploaded reference images, the photos are the source of
  // truth — strip the AI-invented RGB hex colour codes out of the script so
  // they can't contradict the references (and so the editor stays clean).
  const hasRefImages =
    (input.character_images?.length ?? 0) > 0 || (input.product_images?.length ?? 0) > 0;
  if (hasRefImages) {
    for (const seg of breakdown.segments) {
      if (seg.motion_prompt) seg.motion_prompt = stripHexCodes(seg.motion_prompt);
      if (seg.first_frame_prompt) seg.first_frame_prompt = stripHexCodes(seg.first_frame_prompt);
    }
    for (const lock of breakdown.character_locks) {
      if (lock.dna) lock.dna = stripHexCodes(lock.dna);
      if (lock.signature_features) lock.signature_features = stripHexCodes(lock.signature_features);
    }
    if (breakdown.product_dna) breakdown.product_dna = stripHexCodes(breakdown.product_dna);
  }
  // A backdrop photo makes the scene-bible hex redundant too — strip it so the
  // uploaded location stays the single source of truth.
  if ((input.background_images?.length ?? 0) > 0 && breakdown.scene_bible) {
    const sb = breakdown.scene_bible;
    sb.backdrop = stripHexCodes(sb.backdrop ?? "");
    sb.color_grade = stripHexCodes(sb.color_grade ?? "");
    sb.lighting = stripHexCodes(sb.lighting ?? "");
  }

  // LỚP C — automatic, targeted PRE-RENDER repair. A+B validation itself is
  // free. Only critical/high segments are sent together in one compact text
  // repair call per round; clean segments and approved dialogue stay frozen.
  // This never calls Nano Banana, Veo or any image/video generation endpoint.
  let preRenderReport: SemanticValidationReport;
  if (LLM_REPAIR_ENABLED) {
    const repairResult = await runPreRenderLayerC({
      input: contextBoundInput,
      breakdown,
      analysis,
      provider: activeStoryboardProvider,
      deadlineMs,
      sourceScript,
    });
    breakdown = repairResult.breakdown;
    preRenderReport = repairResult.report;
    if (repairResult.repairRounds > 0) {
      const repairedParts = [
        repairResult.repairedSegmentNumbers.length > 0
          ? `cảnh ${repairResult.repairedSegmentNumbers.join(", ")}`
          : "",
        repairResult.repairedCharacterNames.length > 0
          ? `khóa nhân vật ${repairResult.repairedCharacterNames.join(", ")}`
          : "",
      ].filter(Boolean);
      warnings.push(
        `Lớp C đã tự sửa ${repairedParts.join(" và ")} ` +
          `trong ${repairResult.repairRounds} vòng, được critic xác nhận sạch sau ` +
          `${repairResult.criticAudits} lượt; không tạo lại cảnh sạch.`
      );
    }
  } else {
    // FREE deterministic gate only — no LLM critic/repair, so ZERO token burn.
    preRenderReport = validatePreRenderGates(contextBoundInput, breakdown);
  }
  // NON-BLOCKING PREVIEW: never throw here. Any unresolved Critical/High is
  // carried to the result screen; the separate Export Readiness gate then
  // locks JSON/PUSH/ZIP until explicit targeted repair confirms a clean state.
  if (!preRenderReport.ok) flagUnresolvedScenes(preRenderReport, warnings);

  enforceChildSafeWording(input, breakdown);

  // Prompt assembly is best-effort: if it fails, still return the script so
  // the user can review/edit it (the prompts get rebuilt on finalize anyway).
  let videoPrompt = "";
  try {
    videoPrompt = assemblePlanPrompts(input, breakdown, analysis, provider);
  } catch (e) {
    console.error("[Storyboard] prompt assembly failed:", e);
    warnings.push("Một số prompt chưa dựng được, sẽ tạo lại khi bạn duyệt kịch bản.");
  }

  return { success: true, data: { breakdown, analysis, videoPrompt, warnings, ...(longTotal ? { long_video_total: longTotal } : {}) } };
}

/** Phase A — its own request and time budget. */
export async function prepareStoryboardPlan(
  input: StoryboardGenerationInput,
  provider: AIProvider = "gemini"
): Promise<ActionResult<StoryboardPlanPrep>> {
  const warnings: string[] = [];
  const deadlineMs = Date.now() + PLAN_GENERATION_BUDGET_MS;
  try {
    input = normalizePlanInput(input);
    const invalid = invalidPlanInput(input);
    if (invalid) return { success: false, error: invalid };
    return { success: true, data: await runPlanPrep(input, provider, deadlineMs, warnings) };
  } catch (err) {
    console.error("[Storyboard] plan preparation failed:", err);
    return { success: false, error: friendlyPlanError(err) };
  }
}

/** Phase B — storyboard JSON from phase A's result, with a fresh time budget. */
export async function buildStoryboardPlan(
  input: StoryboardGenerationInput,
  provider: AIProvider,
  prep: StoryboardPlanPrep
): Promise<ActionResult<StoryboardPlan>> {
  const warnings: string[] = [...(prep.warnings ?? [])];
  const deadlineMs = Date.now() + PLAN_GENERATION_BUDGET_MS;
  try {
    input = normalizePlanInput(input);
    const invalid = invalidPlanInput(input);
    if (invalid) return { success: false, error: invalid };
    return await runPlanBuild(input, provider, prep, deadlineMs, warnings);
  } catch (err) {
    console.error("[Storyboard] plan generation failed:", err);
    return { success: false, error: friendlyPlanError(err) };
  }
}

/** Both phases in ONE request (one shared budget) — kept for older callers. */
export async function generateStoryboardPlan(
  input: StoryboardGenerationInput,
  provider: AIProvider = "gemini"
): Promise<ActionResult<StoryboardPlan>> {
  const warnings: string[] = [];
  const deadlineMs = Date.now() + PLAN_GENERATION_BUDGET_MS;
  try {
    input = normalizePlanInput(input);
    const invalid = invalidPlanInput(input);
    if (invalid) return { success: false, error: invalid };
    const prep = await runPlanPrep(input, provider, deadlineMs, warnings);
    return await runPlanBuild(input, provider, prep, deadlineMs, warnings);
  } catch (err) {
    console.error("[Storyboard] plan generation failed:", err);
    return { success: false, error: friendlyPlanError(err) };
  }
}

/**
 * Builds the ready-to-paste Veo prompts (per-segment full_prompt + the overall
 * videoPrompt) from a breakdown. Pulled out so it can be re-run AFTER the user
 * edits the script (finalizeScript), keeping the prompts in sync with edits.
 * Mutates each segment's full_prompt and resets first_frame_url.
 */
function assemblePlanPrompts(
  input: StoryboardGenerationInput,
  breakdown: StoryboardGenerationOutput,
  analysis: StoryboardAnalysis,
  provider: AIProvider
): string {
  const ctx = buildRefContext(input, breakdown, analysis, provider);
  const referencedCharacterNames = uploadedCharacterNameSet(input);
  const creativeRoute = resolveCreativeRoute(input);
  const creativeDirective = [
    renderCreativeVisualDirective(input),
    compactGenreStoryboardDirective(input),
  ].filter(Boolean).join("\n");
  const veoCreativeDirective = makeVeoSafe(creativeDirective);
  const palette = breakdown.style_guide?.color_palette ?? [];
  // Genre-appropriate ambient sound (kitchen sizzle for cooking, gym energy for
  // fitness, …) added to every clip's Veo prompt automatically.
  const ambientAudio = genreAmbientAudio(input.genre, input.video_goal);
  // IMPORTANT: makeVeoSafe scrubs LLM-generated text (which may contain "real
  // person / exact face / celebrity" wording). Apply it ONLY to the model's own
  // fields — NEVER wrap the fully-assembled prompt, or it corrupts the clean,
  // intentional template wording (e.g. "…or recognisable public figure" would
  // get mangled into gibberish).
  const charDesc = makeVeoSafe(ctx.charDescVeo);
  const productDesc = ctx.productDnaText ? makeVeoSafe(ctx.productDnaText) : ctx.productDnaText;
  // TẦNG 9 (audio law): every character carries a FULL locked voice profile —
  // model-filled when present, gender/child-appropriate default otherwise.
  const characterVoices: Record<string, string> = {};
  for (const l of breakdown.character_locks ?? []) {
    if (l.name?.trim()) {
      characterVoices[l.name.trim()] = (l.voice ?? "").trim() || defaultVoiceFor(l.gender, l.is_child);
    }
  }
  for (const [segmentIndex, seg] of breakdown.segments.entries()) {
    seg.first_frame_url = null;
    // CAST-SYNC: in a multi-character scene, describe EVERY present character
    // (each with their locked look + child flag) instead of only the main one.
    const presentLocks = presentLocksFor(seg, breakdown);
    // COOKING CAST SCOPING: per-segment cast is authoritative. Clips with an
    // explicitly empty cast are hands-only (no face, no invented presenter);
    // a listed character (the final eating payoff) uses their locked look —
    // never the global charDesc fallback, which would leak the person into
    // every hands-only clip now that uploads are kept for cooking.
    const castDesc =
      presentLocks.length > 1
        ? presentLocks
            .map((l) =>
              makeVeoSafe(
                `${characterLineForPrompt(l, referencedCharacterNames)}${
                  !referencedCharacterNames.has(l.name.trim().toLowerCase()) && l.is_child
                    ? " — a CHILD with true child age, size and proportions"
                    : ""
                }`
              )
            )
            .join(" | ")
          : ctx.isCooking
          ? presentLocks.length === 1
            ? makeVeoSafe(characterLineForPrompt(presentLocks[0]!, referencedCharacterNames))
            : COOKING_HANDS_ONLY_SUBJECT
          : presentLocks.length === 1
            ? makeVeoSafe(characterLineForPrompt(presentLocks[0]!, referencedCharacterNames))
            : charDesc;
    // buildSegmentVeoPrompt now strips ALL hex from its own output (Veo burns
    // "#A9C7E8" onto the frame as a name tag), so no wrap needed here.
    // Cooking references: the HOOK is a finished-dish-only money shot; middle
    // clips use ingredient references; the final plating clip resolves on the
    // finished dish (and carries the eating character when one is uploaded).
    const isFinalClip = segmentIndex === breakdown.segments.length - 1;
    const showFinishedDish = ctx.isCooking && (segmentIndex === 0 || isFinalClip);
    const showIngredientRefs = ctx.isCooking && segmentIndex > 0 && !isFinalClip;
    seg.full_prompt = buildSegmentVeoPrompt({
      characterDescription: castDesc,
      realityProfile: breakdown.context_ir?.reality_profile,
      sceneIntent: seg.scene_intent,
      worldContext: breakdown.world_context,
      setting: makeVeoSafe(seg.first_frame_prompt ?? ""),
      spatialLayout: seg.spatial_layout,
      locationId: seg.location_id,
      transitionIn: seg.transition_in,
      stateLedger: seg.state_ledger,
      productDescription:
        !ctx.isCooking || showFinishedDish ? productDesc : undefined,
      ingredients:
        !ctx.isCooking || showIngredientRefs ? ctx.ingredientsText : undefined,
      sceneBible: ctx.sceneBible,
      colorPalette: palette,
      motionPrompt: makeVeoSafe(seg.motion_prompt),
      dialogue: seg.dialogue,
      dialogueLanguage: ctx.dialogueLanguage,
      narratorVoiceStyle: input.narrator_voice_style,
      speaker: seg.speaker,
      dialogueTurns: seg.dialogue_lines,
      characterVoices,
      characterNames: ctx.characterNames,
      charactersInScene: seg.characters_in_scene,
      speakerVoice: seg.speaker ? characterVoices[seg.speaker.trim()] : undefined,
      ambientAudio: input.ambience_enabled === false ? undefined : ambientAudio,
      environmentRef: seg.environment_ref,
      hasLocationRef: ctx.bgRefs.length > 0,
      creativeDirective: veoCreativeDirective,
      renderMedium: creativeRoute.effective_character_representation,
      hasCharacterReference: presentLocks.some((lock) =>
        referencedCharacterNames.has(lock.name.trim().toLowerCase())
      ),
    });
  }
  return buildVideoPromptText({
    title: breakdown.title,
    characterDescription: charDesc,
    realityProfile: breakdown.context_ir?.reality_profile,
    productDescription: productDesc,
    ingredients: ctx.ingredientsText,
    sceneBible: ctx.sceneBible,
    setting: input.setting || "Unspecified",
    style: ctx.boardStyle,
    aspectRatio: ctx.aspectRatio,
    colorPalette: palette,
    dialogueLanguage: ctx.dialogueLanguage,
    narratorVoiceStyle: input.narrator_voice_style,
    characterNames: ctx.characterNames,
    characterVoices,
    ambientAudio: input.ambience_enabled === false ? undefined : ambientAudio,
    creativeDirective: veoCreativeDirective,
    renderMedium: creativeRoute.effective_character_representation,
    marketing: breakdown.marketing_structure,
    segments: breakdown.segments.map((s, segmentIndex) => {
      const isFinalClip = segmentIndex === breakdown.segments.length - 1;
      const showFinishedDish = ctx.isCooking && (segmentIndex === 0 || isFinalClip);
      const showIngredientRefs = ctx.isCooking && segmentIndex > 0 && !isFinalClip;
      const segmentLocks = presentLocksFor(s, breakdown);
      const segmentCharacterDescription = segmentLocks.length > 0
        ? segmentLocks
            .map((lock) => characterLineForPrompt(lock, referencedCharacterNames))
            .join(" | ")
        : charDesc;
      return {
      segment_number: s.segment_number,
      title: s.title,
      role: s.marketing_role,
      scene_intent: s.scene_intent,
      duration_seconds: s.duration_seconds,
      motion_prompt: makeVeoSafe(s.motion_prompt),
      dialogue: s.dialogue,
      speaker: s.speaker,
      dialogue_lines: s.dialogue_lines,
      setting: makeVeoSafe(s.first_frame_prompt ?? ""),
      spatial_layout: s.spatial_layout,
      environment_ref: s.environment_ref,
      location_id: s.location_id,
      continuity_mode: s.continuity_mode,
      transition_in: s.transition_in,
      state_ledger: s.state_ledger,
      characters_in_scene: s.characters_in_scene,
      continuity_note: s.continuity_note,
      beats: s.beats,
      productDescription:
        ctx.isCooking ? (showFinishedDish ? productDesc ?? null : null) : undefined,
      ingredients:
        ctx.isCooking ? (showIngredientRefs ? ctx.ingredientsText ?? null : null) : undefined,
      characterDescription: segmentCharacterDescription,
      hasCharacterReference: segmentLocks.some((lock) =>
        referencedCharacterNames.has(lock.name.trim().toLowerCase())
      ),
    };
    }),
  });
}

/**
 * Re-assemble prompts from a user-EDITED breakdown before building boards, so
 * the Veo prompts reflect the edits (gender, dialogue, action, etc.).
 */
export async function finalizeScript(params: {
  input: StoryboardGenerationInput;
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  provider?: AIProvider;
}): Promise<ActionResult<{ breakdown: StoryboardGenerationOutput; videoPrompt: string }>> {
  const provider = params.provider ?? "gemini";
  try {
    // The review editor can update either the legacy single-line field or the
    // turn-taking array. Reconcile them once more at the approval boundary so
    // stale generated dialogue can never outrank what the user currently sees.
    // No script index here on purpose: at the approval boundary the user's own
    // speaker edits in the preview are authoritative and must not be rewritten.
    let breakdown = params.breakdown;
    // NON-BLOCKING: normalise the user-approved script, but a content check must
    // never fail the finalize — the user already saw + accepted this preview.
    try {
      normalizeRepairCandidate(params.input, breakdown, params.analysis);
    } catch (e) {
      console.warn("[Storyboard] finalize normalise skipped:", e);
    }

    // The paid Lớp C loop is OFF by default (it đốt token và chặn cả finalize chỉ
    // vì 1 cảnh lỗi). The user-approved script now ALWAYS finalizes; the bounded
    // repair runs only when STORYBOARD_LLM_REPAIR=1, and even then never fails the
    // finalize on validation — user edits at the approval boundary are respected.
    if (LLM_REPAIR_ENABLED) {
      const finalizeDeadlineMs = Date.now() + 120_000;
      const repairResult = await runPreRenderLayerC({
        input: params.input,
        breakdown,
        analysis: params.analysis,
        provider,
        deadlineMs: finalizeDeadlineMs,
      });
      breakdown = repairResult.breakdown;
    }
    // The user's edits pass the same child-safe wording as the generated script.
    enforceChildSafeWording(params.input, breakdown);

    const videoPrompt = assemblePlanPrompts(
      params.input,
      breakdown,
      params.analysis,
      provider
    );
    return { success: true, data: { breakdown, videoPrompt } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi xử lý kịch bản" };
  }
}

export interface ExportRepairResult {
  breakdown: StoryboardGenerationOutput;
  videoPrompt: string;
  report: SemanticValidationReport;
  used_ai: boolean;
  repaired_segment_numbers: number[];
  repaired_character_names: string[];
  status: StoryboardRepairStatus;
}

function findingsForExportRepairTarget(
  report: SemanticValidationReport,
  breakdown: StoryboardGenerationOutput,
  segmentNumber?: number
): SemanticValidationReport {
  const segment = breakdown.segments.find(
    (candidate) => candidate.segment_number === segmentNumber
  );
  const cast = new Set(
    (segment?.characters_in_scene ?? []).map((name) => name.trim().toLowerCase())
  );
  const relevant = segmentNumber === undefined
    ? report.findings
    : report.findings.filter(
        (finding) =>
          (finding.scope === "segment" && finding.segment_number === segmentNumber) ||
          (finding.scope === "character" &&
            typeof finding.character === "string" &&
            cast.has(finding.character.trim().toLowerCase()))
      );
  // Do not pay to send the same deterministic defect twice when it was observed
  // at both source and compiled-prompt layers.
  const seen = new Set<string>();
  const findings = relevant.filter((finding) => {
    const signature = [
      finding.code,
      finding.scope,
      finding.segment_number ?? "",
      finding.character ?? "",
      finding.message,
    ].join("|");
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
  return buildReport(
    findings,
    segmentNumber === undefined ? "export repair" : `export repair scene ${segmentNumber}`
  );
}

/**
 * Explicit export repair: called only after the user presses a repair button.
 * Deterministic normalization/validation is free; if blocking findings remain,
 * exactly one targeted repair batch is allowed for this click. No critic audit,
 * no semantic retry loop and no image/thumbnail generation occurs here.
 */
export async function repairExportFindings(params: {
  input: StoryboardGenerationInput;
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  provider?: AIProvider;
  segmentNumber?: number;
}): Promise<ActionResult<ExportRepairResult>> {
  const provider = params.provider ?? "gemini";
  try {
    let breakdown = structuredClone(params.breakdown);
    normalizeRepairCandidate(params.input, breakdown, params.analysis);
    let fullReport = validatePreRenderGates(params.input, breakdown);
    const scopedReport = findingsForExportRepairTarget(
      fullReport,
      breakdown,
      params.segmentNumber
    );

    if (scopedReport.ok) {
      return {
        success: true,
        data: {
          breakdown,
          videoPrompt: assemblePlanPrompts(params.input, breakdown, params.analysis, provider),
          report: fullReport,
          used_ai: false,
          repaired_segment_numbers: [],
          repaired_character_names: [],
          status: fullReport.ok ? "clean" : "unrepairable",
        },
      };
    }

    let usedAi = false;
    const loop = await runStoryboardRepairLoop({
      breakdown,
      maxRounds: 1,
      validate: (candidate) =>
        findingsForExportRepairTarget(
          validatePreRenderGates(params.input, candidate),
          candidate,
          params.segmentNumber
        ),
      repair: async (candidate, request) => {
        usedAi = true;
        return repairStoryboardSegments({
          input: params.input,
          breakdown: candidate,
          segmentNumbers: request.target_segment_numbers,
          characterNames: request.target_character_names,
          findings: request.findings,
          round: 1,
          provider,
          timing: {
            deadlineMs: Date.now() + 90_000,
            maxAttempts: 1,
          },
        });
      },
      afterMerge: (candidate) =>
        normalizeRepairCandidate(params.input, candidate, params.analysis),
    });
    breakdown = loop.breakdown;
    fullReport = validatePreRenderGates(params.input, breakdown);

    return {
      success: true,
      data: {
        breakdown,
        videoPrompt: assemblePlanPrompts(params.input, breakdown, params.analysis, provider),
        report: fullReport,
        used_ai: usedAi,
        repaired_segment_numbers: loop.repaired_segment_numbers,
        repaired_character_names: loop.repaired_character_names,
        status: fullReport.ok ? "clean" : loop.status,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Sửa lỗi export thất bại: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Long video, next part: write the next (up to five) clips of a story that was
 * started by buildStoryboardPlan with long_video_total. Each call has its own
 * server budget; the browser calls it until the breakdown has every clip.
 * The clips are written by the targeted segment writer from placeholders that
 * carry the previous clip's end state, then the same deterministic guards as a
 * repaired breakdown run over the whole story.
 */
export async function extendStoryboardPlan(params: {
  input: StoryboardGenerationInput;
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  provider?: AIProvider;
  totalSegments: number;
}): Promise<ActionResult<{ breakdown: StoryboardGenerationOutput; videoPrompt: string; written: number; remaining: number }>> {
  const provider = params.provider ?? "gemini";
  try {
    const input = normalizePlanInput(params.input);
    const total = Math.max(1, Math.min(60, Math.round(params.totalSegments)));
    const range = nextLongVideoRange(params.breakdown, total);
    if (!range) {
      return { success: true, data: { breakdown: params.breakdown, videoPrompt: assemblePlanPrompts(input, params.breakdown, params.analysis, provider), written: 0, remaining: 0 } };
    }
    const candidate = structuredClone(params.breakdown);
    candidate.segments = [...candidate.segments, ...stubSegments(candidate, input, range.from, range.to, total)];
    const batch = await repairStoryboardSegments({
      input: { ...input, resolved_context: params.breakdown.context_ir ?? input.resolved_context },
      breakdown: candidate,
      segmentNumbers: Array.from({ length: range.to - range.from + 1 }, (_, i) => range.from + i),
      characterNames: [],
      findings: longVideoFindings(input, range.from, range.to, total),
      round: 1,
      provider,
      timing: { deadlineMs: Date.now() + PLAN_GENERATION_BUDGET_MS - 30_000, maxAttempts: 2 },
    });
    let breakdown = mergeLongVideoPart(structuredClone(params.breakdown), batch.segments as never, range.from, range.to, total);
    const written = breakdown.segments.length - params.breakdown.segments.length;
    if (written > 0) {
      normalizeRepairCandidate(input, breakdown, params.analysis);
      breakdown = mergeLongVideoPart(breakdown, [], 1, 0, total);
    }
    return {
      success: true,
      data: {
        breakdown,
        videoPrompt: assemblePlanPrompts(input, breakdown, params.analysis, provider),
        written,
        remaining: Math.max(0, total - breakdown.segments.length),
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Viết tiếp video dài thất bại: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Per-scene "Tạo lại" in the script editor: after the user edits/adds dialogue
 * turns for ONE segment, the AI re-choreographs that segment's action, beats
 * and turn timing around the new lines — keeping the chain with the untouched
 * neighbouring segments. The user's edited lines are LOCKED: whatever the model
 * returns, the turns' text/speaker are forced back to the user's exact edit.
 */
export async function rewriteSegment(params: {
  input: StoryboardGenerationInput;
  breakdown: StoryboardGenerationOutput;
  segmentIndex: number;
  provider?: AIProvider;
}): Promise<ActionResult<{ segment: VideoSegment; warnings: string[] }>> {
  const provider = params.provider ?? "gemini";
  const warnings: string[] = [];
  try {
    const original = params.breakdown.segments[params.segmentIndex];
    if (!original) return { success: false, error: "Không tìm thấy cảnh cần viết lại." };

    const segment = await rewriteStoryboardSegment({
      input: params.input,
      breakdown: params.breakdown,
      segmentIndex: params.segmentIndex,
      provider,
    });

    // LOCK the user's edited lines: keep the model's timing/choreography but
    // force each turn's text + speaker back to exactly what the user typed.
    const userTurns =
      original.dialogue_lines && original.dialogue_lines.length > 0
        ? original.dialogue_lines
        : original.dialogue && original.dialogue.trim()
          ? [{ speaker: (original.speaker ?? "").trim(), text: original.dialogue.trim() }]
          : [];
    if (userTurns.length > 0) {
      const modelTurns = segment.dialogue_lines ?? [];
      segment.dialogue_lines = userTurns.map((t, i) => ({
        speaker: (t.speaker ?? "").trim(),
        delivery: t.delivery,
        camera_beat: t.camera_beat ?? modelTurns[i]?.camera_beat,
        text: t.text.trim(),
        start_s: modelTurns[i]?.start_s,
        end_s: modelTurns[i]?.end_s,
      }));
      segment.dialogue = userTurns[0]!.text;
      segment.speaker = userTurns[0]!.speaker;
    } else {
      segment.dialogue_lines = undefined;
      segment.dialogue = "";
      segment.speaker = "";
    }

    // A motivated wardrobe change must survive the rewrite even if the model
    // forgets to echo it back — the original segment's state is authoritative.
    if (!segment.wardrobe_state?.length && original.wardrobe_state?.length) {
      segment.wardrobe_state = original.wardrobe_state;
    }
    if (!segment.spatial_layout && original.spatial_layout) {
      segment.spatial_layout = original.spatial_layout;
    }

    // Same post-processing pipeline as a fresh breakdown, scoped to this segment.
    if (segment.motion_prompt) segment.motion_prompt = makeVeoSafe(segment.motion_prompt);
    if (segment.first_frame_prompt)
      segment.first_frame_prompt = makeVeoSafe(segment.first_frame_prompt);
    sanitizeUploadedCharacterSceneText(params.input, {
      ...params.breakdown,
      segments: [segment],
    });
    const hasRefImages =
      (params.input.character_images?.length ?? 0) > 0 ||
      (params.input.product_images?.length ?? 0) > 0;
    if (hasRefImages) {
      if (segment.motion_prompt) segment.motion_prompt = stripHexCodes(segment.motion_prompt);
      if (segment.first_frame_prompt)
        segment.first_frame_prompt = stripHexCodes(segment.first_frame_prompt);
    }
    // TẦNG 9 turn-taking clamp on the single rewritten segment (retimes turns,
    // syncs characters_in_scene with the speakers, mirrors the single form).
    const scopedBreakdown = { ...params.breakdown, segments: [segment] };
    enforceMenuCharacterContract(params.input, scopedBreakdown, {
      characterDescriptions: {},
      productDescriptions: {},
      ingredientDescriptions: {},
      backgroundDescription: "",
    });
    normalizeDialogue(scopedBreakdown);
    // The editor's current lines were explicitly typed/approved by the user;
    // keep that text verbatim while still forcing narrator ownership.
    enforceAnonymousNarrationContract(params.input, scopedBreakdown, {
      preserveCurrentText: true,
    });
    // Product shoot: plan beats over the WHOLE video so this clip keeps its own
    // place in the hook → reveal → detail → proof → hero arc.
    enforceProductShootContract(resolveInputProductShoot(params.input), {
      character_locks: [...(params.breakdown.character_locks ?? [])],
      segments: params.breakdown.segments.map((s, i) => (i === params.segmentIndex ? segment : { ...s })),
    });
    bindOnScreenSpeakersToCameraBeats(scopedBreakdown);
    enforceSingleDialogueClock(scopedBreakdown);
    enforceSceneCastContract(scopedBreakdown);
    sanitizeContinuityNotes(scopedBreakdown);
    enforceSpatialTopology(scopedBreakdown);
    normalizeSegmentAudioAuthority(scopedBreakdown);

    const violations = findLawViolations(
      `${segment.motion_prompt ?? ""} ${segment.first_frame_prompt ?? ""}`
    );
    if (violations.length > 0) {
      warnings.push(
        `Cảnh ${segment.segment_number}: phát hiện cách viết tắt bị cấm (${violations.join(", ")}) — hãy kiểm tra lại mô tả hành động.`
      );
    }

    if (castHasChild(params.breakdown.character_locks, params.input.cute_kids)) Object.assign(segment, childSafeDeep(segment));
    return { success: true, data: { segment, warnings } };
  } catch (err) {
    console.error("[Storyboard] segment rewrite failed:", err);
    return {
      success: false,
      error: `Viết lại cảnh thất bại: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

// ─── Phase 2: one board image per call (small request + response) ──────────

export type BoardKind = "segment" | "master" | "keyframe" | "thumbnail";

export async function generateBoardImage(params: {
  input: StoryboardGenerationInput;
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  kind: BoardKind;
  segmentIndex?: number;
  provider?: AIProvider;
  /** Base64 of a previously-rendered board, used to pin wardrobe/look across boards. */
  anchorImage?: string;
}): Promise<ActionResult<{ url: string }>> {
  const { input, breakdown, analysis } = params;
  const hasUserVisualReferences =
    (input.character_images?.length ?? 0) > 0 ||
    (input.product_images?.length ?? 0) > 0 ||
    (input.ingredient_images?.length ?? 0) > 0 ||
    (input.background_images?.length ?? 0) > 0;
  // DALL-E text-to-image cannot consume these uploads. Whenever the user has
  // supplied a character, product or location photo, route the IMAGE call to
  // Gemini automatically so "reference lock" is a real input mode rather than
  // a text-only promise. Script/storyboard text provider remains unchanged.
  const provider: AIProvider = hasUserVisualReferences
    ? "gemini"
    : params.provider ?? "gemini";
  const ctx = buildRefContext(input, breakdown, analysis, provider);
  const referencedCharacterNames = uploadedCharacterNameSet(input);
  const creativeDirective = renderCreativeVisualDirective(input);

  try {
    if (params.kind === "master") {
      const masterRefs = buildBoardRefs(ctx, undefined, {
        includeIngredients: false,
      });
      const masterImages = [...masterRefs.images];
      const masterDescriptors = [...masterRefs.descriptors];
      if (
        params.anchorImage &&
        ctx.canChain &&
        ctx.characterRefs.length === 0 &&
        masterImages.length < MAX_BOARD_REFS
      ) {
        masterImages.push({
          base64: params.anchorImage,
          mimeType: "image/jpeg",
          label: "SECONDARY GENERATED BOARD ANCHOR — use only for wardrobe continuity; never override the earlier user menu references.",
        });
        masterDescriptors.push({ role: "anchor" });
      }
      const r = await generateMasterBoard({
        title: breakdown.title,
        totalDuration: breakdown.total_duration_seconds,
        segmentCount: breakdown.segments.length,
        moodTags: breakdown.mood_tags,
        segments: breakdown.segments.map((s) => {
          const spatial = resolveSpatialLayout({
            layout: s.spatial_layout,
            setting: s.first_frame_prompt,
            motion: s.motion_prompt,
            characterNames: s.characters_in_scene,
          });
          return {
          segment_number: s.segment_number,
          title: s.title,
          // Panel = its clip's REAL location + action (a panel drawn in the
          // wrong place breaks the whole master-sheet staging-reference flow:
          // prompt said balcony while panel 1 showed a kitchen).
          action: [
            s.beats?.[0]?.beat || s.title,
            (s.first_frame_prompt ?? "").replace(/\s+/g, " ").trim().slice(0, 90),
            renderSpatialTopologyBoardHint(spatial),
          ]
            .filter(Boolean)
            .join(" — SETTING: "),
          dialogue: s.dialogue,
          };
        }),
        characterDescription: ctx.charDescDna,
        characterName: breakdown.character_locks?.[0]?.name,
        presentCharacters: (breakdown.character_locks ?? []).map((l) => ({
          name: l.name,
          description: characterLineForPrompt(l, referencedCharacterNames),
          isChild: !!l.is_child,
        })),
        style: ctx.boardStyle,
        colorPalette: breakdown.style_guide?.color_palette ?? [],
        dialogueLanguage: ctx.dialogueLanguage,
        preserveRealFace: ctx.preserveRealFace,
        provider,
        aspectRatio: ctx.boardAspect,
        quality: ctx.quality,
        creativeDirective,
        referenceImages:
          ctx.canChain && masterImages.length > 0 ? masterImages : undefined,
        references:
          ctx.canChain && masterDescriptors.length > 0
            ? masterDescriptors
            : undefined,
      });
      return { success: true, data: { url: r.url } };
    }

    if (params.kind === "thumbnail") {
      // Viral 9:16 cover: stage the HOOK segment's gag as one comedic key-art
      // frame, identity locked to the same reference photos as the boards.
      const hookSeg =
        breakdown.segments.find((s) => s.marketing_role === "hook") ?? breakdown.segments[0];
      const trim = (s?: string | null, n = 260) =>
        (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
      const cast = (breakdown.character_locks ?? []).slice(0, 3).map((l) => ({
        name: l.name,
        description: characterLineForPrompt(l, referencedCharacterNames),
        isChild: !!l.is_child,
      }));
      const thumbRefs = buildBoardRefs(ctx, hookSeg?.characters_in_scene);
      const effectiveRepresentation = resolveCreativeRoute(input).effective_character_representation;
      const stylizedCover = isStylizedCharacterRepresentation(effectiveRepresentation);
      const r = await generateThumbnail({
        title: breakdown.title,
        // The AI-written smash-hook, printed HUGE on the cover (fallback:
        // uppercased short title so older breakdowns still get a headline).
        titleText:
          (breakdown.thumbnail_title ?? "").trim() ||
          breakdown.title.split(/\s+/).slice(0, 5).join(" ").toUpperCase(),
        hook: breakdown.marketing_structure?.hook,
        gagHint: hookSeg ? `${hookSeg.title} — ${trim(hookSeg.motion_prompt)}` : trim(breakdown.synopsis),
        settingHint: trim(ctx.sceneBible?.backdrop || hookSeg?.first_frame_prompt, 200),
        characterDescription: ctx.charDescDna,
        presentCharacters: cast.length > 1 ? cast : undefined,
        productDna: ctx.productDnaText,
        sceneBible: ctx.sceneBible,
        style: ctx.boardStyle,
        preserveRealFace: ctx.preserveRealFace,
        referenceImages: ctx.canChain && thumbRefs.images.length > 0 ? thumbRefs.images : undefined,
        references: ctx.canChain && thumbRefs.descriptors.length > 0 ? thumbRefs.descriptors : undefined,
        provider,
        quality: ctx.quality,
        aspectRatio: input.thumbnail_aspect_ratio ?? "9:16",
        // Live action keeps the established viral cover. A selected stylized
        // medium gets its own script-derived cover so stick figures/animation
        // never drift into photoreal sticker-cutout people.
        creativeDirective: stylizedCover ? creativeDirective : undefined,
        coverTreatment: stylizedCover ? "stylized" : "viral",
      });
      return { success: true, data: { url: r.url } };
    }

    const i = params.segmentIndex ?? 0;
    const seg = breakdown.segments[i];
    if (!seg) return { success: false, error: `Segment ${i} not found` };
    // The HOOK (segment 0) is a finished-dish-only money shot; middle clips use
    // ingredient references; the final plating clip resolves on the finished
    // dish (with the eating character's portrait when one is uploaded).
    const isFinalFrame = i === breakdown.segments.length - 1;
    const showFinishedDish = ctx.isCooking && (i === 0 || isFinalFrame);
    const showIngredientRefs = ctx.isCooking && i > 0 && !isFinalFrame;
    const cookingRefOptions = ctx.isCooking
      ? {
          includeFinishedDish: i === 0 || isFinalFrame,
          includeIngredients: i > 0 && !isFinalFrame,
        }
      : undefined;
    const segmentProductDna =
      !ctx.isCooking || showFinishedDish ? ctx.productDnaText : undefined;
    const segmentIngredients =
      !ctx.isCooking || showIngredientRefs ? ctx.ingredientsText : undefined;
    const spatialLayout = resolveSpatialLayout({
      layout: seg.spatial_layout,
      setting: seg.first_frame_prompt,
      motion: seg.motion_prompt,
      characterNames: seg.characters_in_scene,
    });
    const spatialLock = renderSpatialTopologyLock(spatialLayout);
    const spatiallyLockedFirstFrame = [seg.first_frame_prompt || seg.title, spatialLock]
      .filter(Boolean)
      .join(". ");

    if (params.kind === "keyframe") {
      // Clean single first-frame (veoflow format) at the user's real aspect.
      // CAST-SYNC: attach ONLY the present characters' photos + cast block.
      const kfRefs = buildBoardRefs(ctx, seg.characters_in_scene, cookingRefOptions);
      const firstBeatOnScreenSpeaker = (seg.dialogue_lines ?? []).find(
        (turn) =>
          turn.delivery !== "off_screen" &&
          turn.delivery !== "voiceover" &&
          (turn.camera_beat ?? 1) === 1
      );
      const legacyOnScreenSpeaker = (seg.dialogue_lines?.length ?? 0) === 0 && seg.dialogue?.trim()
        ? seg.speaker?.trim() || null
        : null;
      const keyframeSpeaker = firstBeatOnScreenSpeaker?.speaker?.trim() || legacyOnScreenSpeaker;
      const r = await generateKeyframe({
        segmentNumber: seg.segment_number,
        sceneDescription: spatiallyLockedFirstFrame,
        shot: seg.beats?.[0]?.camera || "[EYE]",
        // Multi-character scene → describe ALL named characters; single → the
        // identity-locked main description. Cooking: an explicitly empty cast
        // is a hands-only clip — never describe the uploaded person there.
        characterDescription: ctx.isCooking
          ? presentLocksFor(seg, breakdown).length > 0
            ? ctx.charDescDna
            : COOKING_HANDS_ONLY_SUBJECT
          : ctx.characterNames.length > 1
            ? ctx.charDescForPoster
            : ctx.charDescDna,
        presentCharacters: presentCastFor(seg, breakdown, referencedCharacterNames),
        productDna: segmentProductDna,
        ingredients: segmentIngredients,
        sceneBible: ctx.sceneBible,
        style: ctx.boardStyle,
        preserveRealFace: ctx.preserveRealFace,
        // The keyframe represents beat 1. Do not rotate a listener-reaction
        // frame toward an off-screen speaker merely because audio is present.
        hasDialogue: Boolean(keyframeSpeaker),
        speakerName: keyframeSpeaker,
        environmentRef: seg.environment_ref,
        referenceImages: ctx.canChain && kfRefs.images.length > 0 ? kfRefs.images : undefined,
        references: ctx.canChain && kfRefs.descriptors.length > 0 ? kfRefs.descriptors : undefined,
        provider,
        aspectRatio: ctx.aspectRatio,
        quality: ctx.quality,
        creativeDirective,
      });
      return { success: true, data: { url: r.url } };
    }

    // WARDROBE/LOOK PIN: feed the first approved board back in as an anchor so
    // every later board copies the EXACT same outfit + accessories (stops the
    // wardrobe drifting into a suit on one board, etc.). The anchor goes FIRST
    // so it's the dominant reference.
    // CAST-SYNC: attach only the PRESENT characters' reference photos.
    const boardRefs = buildBoardRefs(ctx, seg.characters_in_scene, cookingRefOptions);
    let segImages = ctx.canChain && boardRefs.images.length > 0 ? boardRefs.images : [];
    let segDescriptors = ctx.canChain && boardRefs.descriptors.length > 0 ? boardRefs.descriptors : [];
    if (
      params.anchorImage &&
      ctx.canChain &&
      ctx.characterRefs.length === 0 &&
      segImages.length < MAX_BOARD_REFS
    ) {
      segImages = [
        ...segImages,
        {
          base64: params.anchorImage,
          mimeType: "image/jpeg",
          label: "SECONDARY GENERATED BOARD ANCHOR — wardrobe continuity only; uploaded character/location menu references above remain authoritative.",
        },
      ];
      segDescriptors = [...segDescriptors, { role: "anchor" as const }];
    }

    const r = await generateSegmentFrame({
      segmentNumber: seg.segment_number,
      firstFramePrompt: spatiallyLockedFirstFrame,
      beats: seg.beats,
      beatsPerSegment: ctx.beatsPerSegment,
      characterDescription: ctx.isCooking
        ? presentLocksFor(seg, breakdown).length > 0
          ? ctx.charDescDna
          : COOKING_HANDS_ONLY_SUBJECT
        : ctx.charDescDna,
      presentCharacters: presentCastFor(seg, breakdown, referencedCharacterNames),
      productDna: segmentProductDna,
      ingredients: segmentIngredients,
      sceneBible: ctx.sceneBible,
      style: ctx.boardStyle,
      isFirst: i === 0,
      preserveRealFace: ctx.preserveRealFace,
      referenceImages: segImages.length > 0 ? segImages : undefined,
      references: segDescriptors.length > 0 ? segDescriptors : undefined,
      referenceExpressions: ctx.referenceExpressions,
      provider,
      aspectRatio: ctx.boardAspect,
      quality: ctx.quality,
      creativeDirective,
    });
    return { success: true, data: { url: r.url } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Image generation failed" };
  }
}
