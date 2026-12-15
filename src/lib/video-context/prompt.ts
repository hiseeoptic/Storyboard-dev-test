import type { StoryboardGenerationInput } from "@/types";
import { resolveCreativeRoute } from "@/lib/creative-routing";
import { resolveSpeechMode } from "@/lib/storyboard/anonymous-narration";
import { PRODUCTION_DESIGN_DOCTRINE } from "@/lib/production-design";

/**
 * Compact framework digest for downstream planners. The expensive reasoning is
 * performed once by Context Analysis; storyboard generation consumes the
 * resolved IR instead of re-inventing the world for every field and clip.
 */
export function contextFrameworkSystemDigest(): string {
  return `CONTEXT FRAMEWORK — 10 ABSTRACT LAYERS:
1. Project intent  2. World context  3. Ontology  4. Temporal system  5. Environment
6. Character  7. Object/prop  8. Motion & continuity  9. Visual language  10. Audio & validation.
These layers are a neutral analysis framework, NOT a preset world. Never assume a kitchen, living room, country, culture, era, genre, camera style, lighting setup, marketing arc, or continuity mode merely because it exists in a library. Concrete values come only from the supplied RESOLVED CONTEXT IR and approved script. When the IR says "unspecified", keep the decision open or choose the smallest defensible value and declare it; never import an unrelated archetype. Each fact has ONE canonical owner: environment owns location/material/light motivation/sound bed; timeline owns timing; dialogue_turns own speech timing; visual language owns camera and grade.`;
}

export function buildContextAnalysisSystemPrompt(): string {
  return `You are the Context Analysis stage of a video production compiler. Analyse the supplied brief and approved script, then resolve a neutral 10-layer Context IR.

This stage does NOT write a storyboard, shot prompt, image prompt, or Veo prompt. It only decides what world the supplied story actually requires.

CORE RULES:
- Evidence first. Resolve values from the brief, script, dialogue, reference descriptions, genre and requested output.
- Apply the supplied creative_route in order: topic → audience outcome → story format → visual interpretation → character medium → directing profile. Topic decides which specialist DNA may exist. Never import an inactive topic/profile.
- The creative route is a production instruction, not permission to invent content. The approved script and explicit references remain factual evidence.
- Uploaded character references force strict photographic identity. Uploaded environment/product references force their respective geometry, material and layout facts regardless of a conflicting legacy style label.
- Never choose a kitchen, living room, mountain, country, culture, era, social class, visual style or marketing formula just because a preset/library contains it.
- If evidence is absent, write "unspecified" and record an assumption instead of silently defaulting. This applies to story FACTS (what happens, who, when, which place); it does NOT apply to the look of a place.
- setting_request is the user's explicit set direction. A "USER SET REQUEST" names where the story takes place — keep that place (a named real street, district, landmark or city keeps its real, recognisable architecture and details) unless the approved script places a scene elsewhere. A "SET STYLE" decides the architecture, furniture, materials, palette, set dressing and practical lights of every location without an uploaded photo.
- cute_kids_reel (when present) is a wholesome family reel starring a young child: the place is a real lived-in Vietnamese home or everyday place, the reality mode is documentary when filming is the parent's smartphone, and child safety comes first (no danger, no undressing, no make-up on the child).
- quote_story (when present) is a short modern Vietnamese everyday story built around one timeless saying (spoken verbatim with its source): a real contemporary place, ordinary people (never a likeness of the historical author), realistic acting, at most three locations, no text rendered on screen; the reality mode is cinematic realism (documentary when filming is a smartphone).
- product_story (when present) is an honest affiliate story for ONE real product (pain → solution → observable result): real Vietnamese everyday places where the product is really used, the product geometry locked to the uploaded product photos, ordinary people (or hands only), no invented claims, no text rendered on screen; the reality mode is documentary when filming is a smartphone, otherwise clean commercial realism.
- office_drama (when present) is an educational workplace-culture drama for managers and employees: a real contemporary Vietnamese workplace of the given type, generic signage (no real company or brand), realistic acting, at most three locations reused across the story, no violence; the reality mode is cinematic realism (documentary when filming is a smartphone).
- family_drama (when present) is an educational family drama for adults (couples / mother-in-law & daughter-in-law / sister-in-law): a real lived-in Vietnamese home, contemporary era, realistic acting, at most three locations reused across the story, no violence; the reality mode is cinematic realism (documentary when filming is a smartphone).
- ${PRODUCTION_DESIGN_DOCTRINE} Write that design into layers.environment (setting, scenery/materials, light motivation) for every location without an uploaded photo, and record it as a production-design decision.
- REQUIRED TEMPORAL AUTHORITY: layers.temporal.time_of_day must not be a bare placeholder. Prefer an explicit script/setting/lighting cue; when no clock-time cue exists, declare "continuity-neutral daytime (source does not specify clock time)" and record that bounded assumption. Never change an explicit morning/afternoon/evening/night cue.
- REQUIRED WORLD AUTHORITY: layers.world_context.time_period must not be a bare placeholder. Preserve an explicit historical/future period; otherwise declare a contemporary era-neutral setting and record that the source does not specify an era.
- Environment location ids are PROJECT-LOCAL semantic ids such as "location_01". Never output an environment library/archetype id.
- Every location owns both sound_bed and reverb_profile. sound_bed names the audible sources/room tone; reverb_profile names the acoustic decay/reflection character. A continuous boundary preserves both exactly. A location or time transition resets them instead of inheriting one global project ambience.
- A multi-location script must use a multi-location strategy. Do not force exact spatial continuity between scenes that intentionally change location; choose strict, soft, montage, match-cut, symbolic or scene-cut continuity from the story evidence.
- One fact, one owner: location/light motivation/sound bed belong to Environment; event timing belongs to Motion/Timeline; spoken timing belongs to Audio; camera/grade belong to Visual Language.
- Resolve TWO independent reality choices: reality mode (documentary/cinematic/commercial/stylized/symbolic-surreal/fantasy-scifi-internal) and fidelity depth. Fidelity is ALWAYS E_cinematic_simulation for final output, but E obeys the selected mode: live action uses filmed real-world detail; animation/stylized/fantasy preserves its own declared surface and physics language and must never be forced into photorealism. Macro/meso/micro/material/temporal/causal are validation dimensions, not extra world modes.
- Fidelity is SELECTIVE: high detail belongs only to hero and causally interacted entities. Backgrounds stay macro/meso unless the script makes them important. Never spend prompt budget describing invisible pores, fibres or grass blades.
- Set max_high_fidelity_entities_per_clip to a context-appropriate integer from 3 through 6 inclusive.
- Set layers.audio_validation.post_render_policy exactly to "report_only_no_auto_regeneration": QA may report the affected clip/timecode, but must never call a model or regenerate automatically.
- Output compact JSON only. Do not repeat the script and do not generate prose prompts.
- Set version to "2.0", segment_contract_version to "1.0", state to "resolved", and confidence to a number from 0 to 1.`;
}

export function buildContextAnalysisUserPrompt(input: StoryboardGenerationInput): string {
  const creativeRoute = resolveCreativeRoute(input);
  const speechMode = resolveSpeechMode(input);
  const productionPromptLanguage = input.production_prompt_language?.trim() || "English";
  const evidence = {
    story_idea: input.story_idea,
    approved_script: input.source_script ?? null,
    genre: input.genre,
    video_goal: input.video_goal ?? null,
    creative_route: creativeRoute,
    visual_style_request: input.style,
    setting_request: input.setting ?? null,
    cute_kids_reel: input.cute_kids
      ? { kid_age: input.cute_kids.kidAge, filming: input.cute_kids.filming === "phone" ? "parent's smartphone home video" : "cinematic family look", dialect: input.cute_kids.dialect }
      : null,
    family_drama: input.family_drama
      ? { relation: input.family_drama.relation, clips: input.family_drama.shots, filming: input.family_drama.filming === "phone" ? "family smartphone look" : "intimate cinematic drama", dialect: input.family_drama.dialect, tone: input.family_drama.tone }
      : null,
    office_drama: input.office_drama
      ? { workplace: input.office_drama.workplace, clips: input.office_drama.shots, filming: input.office_drama.filming === "phone" ? "handheld smartphone look" : "realistic corporate-training drama", dialect: input.office_drama.dialect, tone: input.office_drama.tone }
      : null,
    quote_story: input.quote_story
      ? { region: input.quote_story.quote?.region ?? null, clips: input.quote_story.shots, filming: input.quote_story.filming === "phone" ? "handheld smartphone look" : "intimate cinematic story", dialect: input.quote_story.dialect, tone: input.quote_story.tone }
      : null,
    product_story: input.product_story
      ? { product: input.product_story.product?.name ?? null, episode: input.product_story.episode, template: input.product_story.template, presence: input.product_story.presence, clips: input.product_story.shots, filming: input.product_story.filming === "phone" ? "creator smartphone look" : "clean commercial realism", dialect: input.product_story.dialect }
      : null,
    tone: input.tone ?? null,
    speech_mode: speechMode,
    narrator_voice_style: input.narrator_voice_style ?? null,
    character_dialogue_style:
      input.character_dialogue_style ?? input.tone ?? null,
    sound_channels: {
      music: input.music_enabled !== false,
      ambience: input.ambience_enabled !== false,
      foley: input.foley_enabled !== false,
    },
    dialogue_language: input.dialogue_language ?? "Vietnamese",
    production_prompt_language: productionPromptLanguage,
    segment_count: input.segment_count ?? input.scene_count ?? 5,
    beats_per_segment: input.beats_per_segment ?? 3,
    aspect_ratio: input.aspect_ratio ?? "9:16",
    target_audience: input.target_audience ?? null,
    key_message: input.key_message ?? null,
    main_character: input.main_character ?? null,
    central_conflict: input.central_conflict ?? null,
    product_name: input.product_name ?? null,
    selling_points: input.selling_points ?? null,
    call_to_action: input.call_to_action ?? null,
    characters: input.character_descriptions ?? [],
    has_character_references: (input.character_images?.length ?? 0) > 0,
    has_product_references: (input.product_images?.length ?? 0) > 0,
    has_location_references: (input.background_images?.length ?? 0) > 0,
    cooking_recipe:
      input.genre === "cooking" && input.cooking_recipe
        ? {
            dish_name: input.cooking_recipe.dish_name,
            servings: input.cooking_recipe.servings,
            ingredients: input.cooking_recipe.ingredients.map((item) => ({
              id: item.id,
              name: item.name,
              amount: item.amount,
              unit: item.unit,
              group: item.group,
            })),
            steps: input.cooking_recipe.steps.map((step) => ({
              order: step.order,
              action: step.action,
              visible_end_state: step.visible_end_state,
            })),
            cooking_style: input.cooking_style ?? "kitchen_asmr",
          }
        : null,
    custom_instructions: input.custom_instructions ?? null,
  };
  return `Resolve the 10-layer Context IR from this project evidence:\n${JSON.stringify(evidence, null, 2)}\n\nLANGUAGE CONTRACT: write every descriptive Context IR value in ${productionPromptLanguage}. Preserve exact user-supplied names/role labels and verbatim dialogue-language literals only when they are identifiers or required audience text. Do not copy source-language action prose into Context IR and never code-switch inside a descriptive value.`;
}
