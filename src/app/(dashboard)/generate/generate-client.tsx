"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import {
  Sparkles,
  Loader2,
  ChevronRight,
  ChevronLeft,
  RotateCw,
  Users,
  Package,
  MapPin,
  Globe,
  Copy,
  Check,
  Download,
  Film,
  Image as ImageIcon,
  AlertTriangle,
  BookOpen,
  Trash2,
  Plus,
  X,
  Folder,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ImageUploader, type UploadedImage } from "@/components/ui/image-uploader";
import {
  prepareStoryboardPlan,
  buildStoryboardPlan,
  extendStoryboardPlan,
  type StoryboardPlanPrep,
  analyzeAffiliateProduct,
  analyzeOutfitImages,
  analyzeCookingRecipe,
  generateBoardImage,
  finalizeScript,
  repairExportFindings,
  rewriteSegment,
  getTopicLibrary,
  type StoryboardResult,
  type StoryboardAnalysis,
} from "@/actions";
import type { TopicCategory } from "@/services/topics";
import { buildVeoJson, genreAmbientAudio } from "@/prompts";
import { CharacterStudio } from "./character-studio";
import { WritersRoom } from "./writers-room";
import { LocationBlueprintEditor } from "./location-blueprint-editor";
import { SetDirectionPanel } from "./set-direction";
import { CuteKidsCard } from "./cute-kids-card";
import { FamilyDramaCard } from "./family-drama-card";
import { familyDramaCast, familyDramaRoomSeed, familyDramaStoryIdea, RELATION_LABEL, type FamilyDramaConfig } from "@/lib/family/family-drama";
import { OfficeDramaCard } from "./office-drama-card";
import { officeDramaCast, officeDramaRoomSeed, officeDramaStoryIdea, AUDIENCE_LABEL, type OfficeDramaConfig } from "@/lib/workplace/office-drama";
import { QuoteStoryCard } from "./quote-story-card";
import { AdvancedOptions, ClassicUiBanner, VideoKindBar, VideoKindLauncher, useSimpleUi, type VideoKind } from "./simple-launcher";
import { quoteRoomSeed, quoteStoryCast, quoteStoryIdea, type QuoteStoryConfig } from "@/lib/quotes/quote-story";
import { ProductStoryCard } from "./product-story-card";
import {
  EPISODE_BY_KIND as PRODUCT_STORY_EPISODES,
  PLATFORM_BY_ID as PRODUCT_STORY_PLATFORMS,
  episodeSubtype as productStorySubtype,
  productStoryCast,
  productStoryIdea,
  productStoryRoomSeed,
  spokenCta as productStoryCta,
  type ProductStoryConfig,
} from "@/lib/product-story/product-story";
import { LocationPresetPanel, roomImages } from "./location-presets";
import {
  emptyLibrary,
  findRoom,
  loadLocationLibrary,
  placeForSegment,
  placeName,
  roomCount,
  saveLocationLibrary,
  setSegmentPhotos,
  shareWithEmptySegments,
  syncPresetPlaces,
  toggleRoomOnSegment,
  type LocationLibrary,
} from "@/lib/location-preset";
import { AGE_LABEL, cuteKidsRoomSeed, cuteKidsStoryIdea, familyCast, type CuteKidsConfig } from "@/lib/kids/cute-kids";
import { OutfitEditor, outfitHasContent, type OutfitDraft } from "./outfit-editor";
import { isChildGroup, outfitCostumeText, resolveFills, type CharacterOutfit, type WearerGroup } from "@/lib/fashion/outfit";
import { MAKEUP_LABEL, type MakeupMode } from "@/lib/character-makeup";
import { composeSettingRequest } from "@/lib/environment/set-styles";
import type { RoomFormPatch } from "@/lib/writers-room/export";
import { loadHandoff } from "@/lib/handoff";
import {
  saveCharacterPreset,
  loadCharacterPreset,
  clearCharacterPreset,
  hasCharacterPreset,
  mergeCharacterReferences,
  normalizeCharacterPreset,
} from "@/lib/character-preset";
import type { ColorLookId } from "@/types";
import { COLOR_LOOK_OPTIONS, colorLooksForGenre } from "@/lib/color-look";
import { buildNanoFlowManifest } from "@/lib/nano-flow/manifest";
import { compactNanoFlowManifest, compactVideoPrompt } from "@/lib/nano-flow/prompt-compaction";
import type { FrameModeOverride } from "@/lib/nano-flow/frame-mode-policy";
import { buildSpeechManifestContract } from "@/lib/storyboard/anonymous-narration";
import {
  validateExportReadiness,
  assessSoftExportPolicy,
  assessContinuityExportGate,
  calculateRepairImprovement,
  validateStoryboardSemantics,
  formatSemanticReport,
  type SemanticValidationReport,
} from "@/lib/validation";
import {
  fingerprintStoryboardPlan,
  StoryboardPlanCache,
} from "@/lib/storyboard/plan-cache";
import { legacyDialogueSupplement } from "@/lib/storyboard/prompt-package";
import { wardrobeOptions, wardrobeGroupLabel } from "@/lib/nano-flow/wardrobe-catalog";
import {
  NANO_FLOW_MESSAGE_SOURCE,
  NANO_FLOW_MESSAGE_TYPE,
} from "@/types/nano-flow";
import { Send } from "lucide-react";
import {
  normalizeShopLink,
  placementItems,
  shopName,
  type PlacementKind,
  type PlacementMode,
  type ProductPlacement,
} from "@/lib/product-placement";
import {
  PRESENCE_OPTIONS,
  PRODUCT_CATEGORIES,
  PRODUCT_SHOT_STYLES,
  STYLE_BY_ID,
  CATEGORY_BY_ID,
  detectProductCategory,
  recommendedStyles,
  type PresenceMode,
  type ProductCategoryId,
  type ProductShotStyleId,
} from "@/lib/product-shoot/catalog";
import type {
  StoryboardStyle,
  StoryboardGenerationInput,
  StoryboardGenerationOutput,
  ImageReference,
  AIProvider,
  ImageQuality,
  AspectRatio,
  VideoGoal,
  AudienceGoal,
  StoryFormat,
  VisualInterpretation,
  CharacterRepresentation,
  DirectingProfileId,
  Genre,
} from "@/types";
import type { CookingRecipeIR, CookingStyle } from "@/lib/cooking";
import type { AffiliateVideoStyle, ProductIR } from "@/lib/product-ir";
import {
  AUDIENCE_GOAL_OPTIONS as CREATIVE_GOAL_OPTIONS,
  STORY_FORMAT_OPTIONS as CREATIVE_FORMAT_OPTIONS,
  VISUAL_INTERPRETATION_OPTIONS as CREATIVE_INTERPRETATION_OPTIONS,
  CHARACTER_REPRESENTATION_OPTIONS as CREATIVE_CHARACTER_OPTIONS,
  characterWorldStylePrompt,
  isStylizedCharacterRepresentation,
  resolveCreativeRoute,
  DIRECTING_PROFILE_OPTIONS as CREATIVE_DIRECTING_OPTIONS,
  type CreativeOption,
} from "@/lib/creative-routing";
import {
  ADVERTISING_SUBTYPE_LABELS,
  genreProductionProfile,
  type DialogueStyleId,
  type NarratorVoiceStyleId,
} from "@/lib/genre-production-profiles";

// ─── Bilingual Labels ──────────────────────────────────────────────────────

type Lang = "vi" | "en";

function localizedCreativeOptions<T extends string>(
  options: CreativeOption<T>[],
  lang: Lang,
): { value: T; label: string }[] {
  return options.map((option) => ({
    value: option.value,
    label: lang === "vi" ? option.label_vi : option.label_en,
  }));
}

function creativeOptionDescription<T extends string>(
  options: CreativeOption<T>[],
  value: T,
  lang: Lang,
): string {
  const option = options.find((item) => item.value === value);
  if (!option) return "";
  return lang === "vi" ? option.description_vi : option.description_en;
}

function creativeOptionLabel<T extends string>(
  options: CreativeOption<T>[],
  value: T,
  lang: Lang,
): string {
  const option = options.find((item) => item.value === value);
  if (!option) return value;
  return lang === "vi" ? option.label_vi : option.label_en;
}

/** Product-ad shooting mode: presence (product only / hands only / people), product
 * category and product shot style — styles that suit the category are listed first. */
function ProductShootPanel({
  lang,
  presence,
  onPresence,
  category,
  onCategory,
  style,
  onStyle,
  notes,
  onNotes,
  detectedCategory,
}: {
  lang: Lang;
  presence: PresenceMode;
  onPresence: (value: PresenceMode) => void;
  category: ProductCategoryId | "auto";
  onCategory: (value: ProductCategoryId | "auto") => void;
  style: ProductShotStyleId | "auto";
  onStyle: (value: ProductShotStyleId | "auto") => void;
  notes: string;
  onNotes: (value: string) => void;
  detectedCategory: ProductCategoryId;
}) {
  const vi = lang === "vi";
  const effectiveCategory = category === "auto" ? detectedCategory : category;
  const recommended = recommendedStyles(effectiveCategory, presence);
  const compatible = PRODUCT_SHOT_STYLES.filter((s) =>
    presence === "with_characters" ? s.value !== "hand_demo" : s.presence.includes(presence)
  ).map((s) => s.value);
  const others = compatible.filter((id) => !recommended.includes(id));
  const activeStyleId = style !== "auto" && compatible.includes(style) ? style : recommended[0];
  const activeStyle = activeStyleId ? STYLE_BY_ID[activeStyleId] : undefined;
  const suitsCategories = activeStyle
    ? PRODUCT_CATEGORIES.filter((c) => c.value !== "general" && c.recommended_styles.includes(activeStyle.value))
    : [];
  const styleLabel = (id: ProductShotStyleId) => (vi ? STYLE_BY_ID[id].label_vi : STYLE_BY_ID[id].label_en);
  return (
    <div className="space-y-3 rounded-lg border p-3">
      <label className="text-sm font-medium">
        {vi ? "Cách quay quảng cáo sản phẩm" : "Product ad shooting mode"}
      </label>
      <div className="grid gap-2 sm:grid-cols-3">
        {PRESENCE_OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-md border p-2.5 transition-colors",
              presence === option.value ? "border-primary bg-primary/5" : "hover:bg-muted/50"
            )}
          >
            <input
              type="radio"
              name="product-presence"
              checked={presence === option.value}
              onChange={() => onPresence(option.value)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{vi ? option.label_vi : option.label_en}</span>
              <span className="block text-[11px] leading-relaxed text-muted-foreground">
                {vi ? option.description_vi : option.description_en}
              </span>
            </span>
          </label>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <span className="text-xs font-medium">{vi ? "Loại sản phẩm" : "Product category"}</span>
          <Select
            value={category}
            onChange={(e) => onCategory(e.target.value as ProductCategoryId | "auto")}
            options={[
              {
                value: "auto",
                label: vi
                  ? `Tự nhận diện (${CATEGORY_BY_ID[detectedCategory].label_vi})`
                  : `Auto-detect (${CATEGORY_BY_ID[detectedCategory].label_en})`,
              },
              ...PRODUCT_CATEGORIES.map((c) => ({ value: c.value, label: vi ? c.label_vi : c.label_en })),
            ]}
          />
        </div>
        <div className="space-y-1">
          <span className="text-xs font-medium">
            {presence === "with_characters"
              ? vi ? "Phong cách cảnh cận sản phẩm" : "Product insert style"
              : vi ? "Phong cách quay sản phẩm" : "Product shot style"}
          </span>
          <Select
            value={style}
            onChange={(e) => onStyle(e.target.value as ProductShotStyleId | "auto")}
            options={[
              {
                value: "auto",
                label: recommended[0]
                  ? vi ? `Tự chọn theo sản phẩm (${styleLabel(recommended[0])})` : `Best fit (${styleLabel(recommended[0])})`
                  : vi ? "Tự chọn theo sản phẩm" : "Best fit",
              },
              ...recommended.map((id) => ({ value: id, label: `★ ${styleLabel(id)}` })),
              ...others.map((id) => ({ value: id, label: styleLabel(id) })),
            ]}
          />
        </div>
      </div>
      {activeStyle && (
        <div className="rounded-md bg-muted/40 p-2.5 text-xs leading-relaxed">
          <span className="block font-medium">{vi ? activeStyle.label_vi : activeStyle.label_en}</span>
          <span className="block text-muted-foreground">{vi ? activeStyle.description_vi : activeStyle.description_en}</span>
          {suitsCategories.length > 0 && (
            <span className="mt-1 block text-muted-foreground">
              {vi ? "Hợp với: " : "Suits: "}
              {suitsCategories.map((c) => (vi ? c.label_vi : c.label_en)).join(", ")}
            </span>
          )}
          <span className="mt-1 block text-muted-foreground">
            {vi ? "Kiểu máy quay được phép: " : "Allowed camera moves: "}
            {activeStyle.camera_moves.join(" · ")}
          </span>
        </div>
      )}
      <Input
        value={notes}
        onChange={(e) => onNotes(e.target.value)}
        placeholder={vi
          ? "Mô tả video mẫu / phong cách mong muốn (tuỳ chọn) — vd: như quảng cáo đồng hồ cao cấp, ánh sáng vàng ấm, nhạc chậm"
          : "Describe a reference video / desired look (optional)"}
      />
      <p className="text-xs text-muted-foreground">
        {presence === "with_characters"
          ? vi
            ? "Có người diễn: kịch bản theo kiểu affiliate — người gặp vấn đề quen thuộc → sản phẩm xuất hiện giải quyết → chứng minh kết quả → kêu gọi mua. Các cảnh cận sản phẩm quay theo phong cách đã chọn."
            : "With people: affiliate problem → product solution → proof → CTA. Product inserts use the chosen style."
          : vi
            ? "Không dùng nhân vật (ảnh nhân vật sẽ bị bỏ qua); lời thoại chuyển thành giọng đọc ngoài khung hình; mọi cảnh quay đúng phong cách đã chọn."
            : "No characters (character photos are ignored); speech becomes off-screen voice-over; every shot follows the chosen style."}
      </p>
    </div>
  );
}

function CameraProfileChecklist({
  options,
  selected,
  lang,
  onChange,
}: {
  options: CreativeOption<DirectingProfileId>[];
  selected: DirectingProfileId[];
  lang: Lang;
  onChange: (profiles: DirectingProfileId[]) => void;
}) {
  const concreteOptions = options.filter((option) => option.value !== "auto");
  const automatic = selected.length === 0;
  const toggle = (profile: DirectingProfileId) => {
    onChange(
      selected.includes(profile)
        ? selected.filter((value) => value !== profile)
        : [...selected, profile]
    );
  };
  return (
    <div className="space-y-2">
      <label className={cn(
        "flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-sm transition-colors",
        automatic ? "border-primary bg-primary/5" : "hover:bg-muted/50"
      )}>
        <input
          type="checkbox"
          checked={automatic}
          onChange={() => onChange([])}
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
        />
        <span>
          <span className="block font-medium">
            {lang === "vi" ? "Tự động phối camera theo từng cảnh" : "Auto-route camera per scene"}
          </span>
          <span className="block text-xs text-muted-foreground">
            {lang === "vi"
              ? "AI tự chọn từ hồ sơ thể loại dựa trên Scene Intent, quy mô không gian và hành động."
              : "AI chooses from the genre profile using Scene Intent, spatial scale and action."}
          </span>
        </span>
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        {concreteOptions.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-start gap-2 rounded-md border p-2.5 transition-colors",
                checked ? "border-primary bg-primary/5" : "hover:bg-muted/50"
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(option.value)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium">
                  {lang === "vi" ? option.label_vi : option.label_en}
                </span>
                <span className="block text-[11px] leading-relaxed text-muted-foreground">
                  {lang === "vi" ? option.description_vi : option.description_en}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

// ─── Nano Flow (text-only) ─────────────────────────────────────────────────
// When true, Storyboard AI stops generating the paid Gemini "nano banana"
// board images and instead writes scripts + prompts only. The images are
// produced downstream by the AutoFlow Reel extension (free nano banana in
// Google Flow) from the exported manifest. See docs/nano-flow-pipeline/.
const NANO_FLOW_TEXT_ONLY = true;

const t = {
  // Page
  pageTitle: { vi: "Tạo Storyboard", en: "Create Storyboard" },
  pageSubtitle: {
    vi: "Mô tả câu chuyện, tải ảnh tham chiếu lên và AI sẽ tạo storyboard hoàn chỉnh",
    en: "Describe your story, upload references, and AI generates a complete storyboard",
  },

  // Steps
  steps: {
    vi: ["Câu chuyện", "Nhân vật", "Sản phẩm", "Bối cảnh", "Phong cách"],
    en: ["Story", "Characters", "Products", "Background", "Style"],
  },

  // Step 1: Story
  storyIdea: { vi: "Ý tưởng / Concept video *", en: "Idea / Video concept *" },
  storyIdeaPlaceholder: {
    vi: "VD: Quảng cáo nồi chiên không dầu — một bà mẹ bận rộn nấu bữa tối ngon lành cho con chỉ trong 15 phút...",
    en: "e.g. Air fryer ad — a busy mom cooks a delicious dinner for her kid in just 15 minutes...",
  },
  scriptTreatment: { vi: "Cách xử lý kịch bản đã viết", en: "Pasted script treatment" },
  thumbnailAspect: { vi: "Tỉ lệ thumbnail", en: "Thumbnail aspect ratio" },
  genre: { vi: "Thể loại", en: "Genre" },
  productBriefTitle: { vi: "Thông tin sản phẩm (cho TVC quảng cáo)", en: "Product brief (for TVC ads)" },
  productBriefHint: {
    vi: "Điền để AI dựng kịch bản quảng cáo bám sát sản phẩm. Không bắt buộc nếu chỉ làm phim kể chuyện.",
    en: "Fill in so the AI builds an ad script around your product. Optional for non-ad stories.",
  },
  productName: { vi: "Tên sản phẩm / dịch vụ", en: "Product / service name" },
  productNamePlaceholder: { vi: "VD: Nồi chiên không dầu XYZ", en: "e.g. XYZ Air Fryer" },
  sellingPoints: { vi: "Điểm bán hàng nổi bật (USP)", en: "Key selling points (USP)" },
  sellingPointsPlaceholder: {
    vi: "VD: Tiết kiệm 80% dầu, nấu nhanh 15 phút, dễ vệ sinh",
    en: "e.g. 80% less oil, 15-min cooking, easy to clean",
  },
  targetAudience: { vi: "Khách hàng mục tiêu", en: "Target audience" },
  targetAudiencePlaceholder: { vi: "VD: Mẹ bỉm sữa 25-40 tuổi, bận rộn", en: "e.g. Busy moms aged 25-40" },
  keyMessage: { vi: "Thông điệp chính", en: "Key message" },
  keyMessagePlaceholder: { vi: "VD: Bữa ngon cho cả nhà chỉ trong 15 phút", en: "e.g. A tasty meal for the family in 15 minutes" },
  callToAction: { vi: "Kêu gọi hành động (CTA)", en: "Call to action (CTA)" },
  callToActionPlaceholder: { vi: "VD: Đặt mua ngay hôm nay, giảm 30%", en: "e.g. Order today, 30% off" },
  setting: { vi: "Bối cảnh", en: "Setting" },
  settingPlaceholder: { vi: "Chọn bối cảnh...", en: "Choose a setting..." },
  settingCustomPlaceholder: { vi: "Mô tả bối cảnh của bạn", en: "Describe your own setting" },
  tone: { vi: "Phong cách lời thoại nhân vật", en: "Character dialogue style" },
  tonePlaceholder: { vi: "Tự động theo thể loại", en: "Auto by genre" },
  toneCustomPlaceholder: { vi: "Mô tả cách nhân vật đối thoại", en: "Describe how characters speak" },

  // Story / film brief
  storyBriefTitle: { vi: "Thông tin câu chuyện (cho phim / kể chuyện)", en: "Story brief (for film / narrative)" },
  storyBriefHint: {
    vi: "Điền để AI dựng cốt truyện có chiều sâu. Không bắt buộc.",
    en: "Fill in so the AI builds a deeper narrative. Optional.",
  },
  mainCharacter: { vi: "Nhân vật chính", en: "Main character" },
  mainCharacterPlaceholder: { vi: "VD: Cô gái 20 tuổi nhút nhát, mơ làm ca sĩ", en: "e.g. A shy 20-year-old girl who dreams of singing" },
  centralConflict: { vi: "Xung đột / Cao trào", en: "Central conflict" },
  centralConflictPlaceholder: { vi: "VD: Phải vượt qua nỗi sợ đứng trên sân khấu", en: "e.g. Must overcome her fear of the stage" },
  themeMessage: { vi: "Thông điệp / Ý nghĩa", en: "Theme / message" },
  themeMessagePlaceholder: { vi: "VD: Dám ước mơ thì sẽ thành công", en: "e.g. Dare to dream and you'll succeed" },
  audienceLabel: { vi: "Đối tượng khán giả", en: "Intended audience" },
  audiencePlaceholder: { vi: "VD: Khán giả trẻ 16-25 tuổi", en: "e.g. Young viewers 16-25" },

  // Step 2: Characters
  charHint: {
    vi: "Mỗi nhân vật chỉ tải 1 ảnh chính diện rõ mặt. Mỗi người phải được thêm thành một nhân vật riêng.",
    en: "Upload exactly one clear front-facing photo per character. Add each person as a separate character.",
  },
  charName: { vi: "Tên nhân vật", en: "Character name" },
  charRole: { vi: "Vai trò (VD: Nhân vật chính)", en: "Role (e.g. Main hero)" },
  charAppearance: {
    vi: "Mô tả ngoại hình (không bắt buộc nếu có ảnh)",
    en: "Appearance description (optional if uploading photos)",
  },
  refExprTitle: { vi: "Biểu cảm trong ảnh tham chiếu", en: "Expressions in the reference strip" },
  refExprHint: {
    vi: "Mỗi board dùng đúng 2 portrait cho từng người: chính diện + nghiêng, không toàn thân và không thêm lưới biểu cảm. Board còn có một overview bối cảnh nhỏ.",
    en: "Each board uses exactly 2 portraits per person: front + profile, with no full-body or expression grid. A small environment overview is also included.",
  },
  refExpr0: { vi: "Không — để Veo tự diễn (khuyên dùng)", en: "None — let Veo act it (recommended)" },
  refExpr2: { vi: "2 biểu cảm", en: "2 expressions" },
  refExpr3: { vi: "3 biểu cảm", en: "3 expressions" },
  charPhotos: { vi: "Ảnh nhân vật", en: "Character Photos" },
  charPhotosHint: { vi: "Một ảnh chính diện rõ toàn bộ khuôn mặt", en: "One clear, front-facing full-face photo" },
  addCharacter: { vi: "Thêm nhân vật", en: "Add Character" },
  photos: { vi: "ảnh", en: "photo(s)" },
  remove: { vi: "Xóa", en: "Remove" },

  // Step 3: Products
  prodHint: {
    vi: "Gắn sản phẩm, trang phục hoặc đồ vật vào video (mọi thể loại): tải ảnh, dán link Shopee/Amazon; trang phục thì chọn nhân vật mặc.",
    en: "Attach products, outfits or props to any video: upload photos, paste a Shopee/Amazon link; outfits are worn by the chosen character.",
  },
  prodName: { vi: "Tên sản phẩm", en: "Product name" },
  prodDesc: { vi: "Mô tả sản phẩm (không bắt buộc)", en: "Product description (optional)" },
  prodPhotos: { vi: "Ảnh sản phẩm / trang phục / đồ vật", en: "Product / outfit / prop photos" },
  prodPhotosHint: { vi: "Tải 1–4 ảnh nhiều góc (lưu từ trang Shopee/Amazon cũng được)", en: "Upload 1–4 angles (photos saved from the Shopee/Amazon page work)" },
  addProduct: { vi: "Thêm vào video", en: "Add to video" },
  // Non-cooking auxiliary object/component references. Cooking has its own
  // separate, explicitly-labelled ingredient intake UI below.
  ingTitle: { vi: "Ảnh phụ / đồ vật tham chiếu (gọi theo tên)", en: "Auxiliary object/component references (by name)" },
  ingHint: {
    vi: "Tải ảnh đồ vật hoặc bộ phận cần xuất hiện (VD: móc áo, modem, chậu cây) kèm TÊN. Đây không phải nguyên liệu đồ ăn và không kích hoạt bối cảnh nấu ăn.",
    en: "Upload a named object or component that must appear (e.g. coat hook, modem, plant pot). These are not food ingredients and never activate cooking imagery.",
  },
  ingName: { vi: "Tên đồ vật / bộ phận (VD: Móc áo gỗ)", en: "Object / component name (e.g. Wooden coat hook)" },
  ingDesc: { vi: "Mô tả ngắn (không bắt buộc)", en: "Short description (optional)" },
  ingImage: { vi: "Ảnh đồ vật / bộ phận", en: "Object / component image" },
  ingImageHint: { vi: "1-2 ảnh rõ nét; chỉ dùng khi cảnh gọi đúng tên đồ vật này", en: "1-2 clear images; used only when the scene calls for this named object" },
  addIngredient: { vi: "Thêm đồ vật / bộ phận", en: "Add object / component" },
  // Review phase
  reviewTitle: { vi: "Duyệt ảnh tham chiếu nhân vật", en: "Review the character reference" },
  reviewHint: {
    vi: "Kiểm tra ảnh nhân vật có giống & đẹp như mong muốn chưa. Chưa ưng thì bấm 'Tạo lại'. Ưng rồi bấm 'Duyệt & dựng storyboard' để khoá ảnh này và dựng toàn bộ board + prompt.",
    en: "Check the character looks right. Not happy? 'Regenerate'. Happy? 'Approve & build' to lock this and build the full storyboard.",
  },
  regenerate: { vi: "Tạo lại ảnh nhân vật", en: "Regenerate character" },
  approveBuild: { vi: "Duyệt & dựng storyboard", en: "Approve & build storyboard" },
  reviewScript: { vi: "Kịch bản (xem trước)", en: "Script (preview)" },

  // Step 4: Background
  bgHint: {
    vi: "Tải lên 2-3 ảnh tham chiếu của địa điểm nơi câu chuyện diễn ra.",
    en: "Upload reference photos of locations where the story takes place.",
  },
  bgName: { vi: "Tên địa điểm (VD: Quán cà phê, Đường phố)", en: "Location name (e.g. Coffee shop, City street)" },
  bgDesc: { vi: "Mô tả (không bắt buộc)", en: "Description (optional)" },
  bgPhotos: { vi: "Ảnh bối cảnh", en: "Background Photos" },
  bgPhotosHint: { vi: "Tải lên 2-3 ảnh tham chiếu của địa điểm", en: "Upload 2-3 reference photos of the location" },
  addBackground: { vi: "Thêm bối cảnh", en: "Add Background" },

  // Step 5: Style
  visualStyle: { vi: "Phong cách hình ảnh *", en: "Visual Style *" },
  sceneCount: { vi: "Số lượng cảnh", en: "Number of Scenes" },
  segmentCount: { vi: "Số đoạn 10 giây (ghép thành video)", en: "Number of 10s segments (chained into video)" },
  segmentCountHint: {
    vi: "Mỗi đoạn = 1 clip 10s trên Omni Flash. Các đoạn được nối liền mạch (frame cuối → frame đầu) để video không bị khựng.",
    en: "Each segment = one 10s clip on Omni Flash. Segments are chained (last frame → next first frame) for seamless playback.",
  },
  forceDialogueLabel: { vi: "Bắt buộc lời thoại tiếng Việt", en: "Force Vietnamese dialogue" },
  forceDialogueHint: {
    vi: "Mỗi đoạn sẽ có một câu thoại tiếng Việt, được nhúng vào prompt theo định dạng Veo để nhân vật nói đúng (lip-sync, không phụ đề).",
    en: "Every segment gets a Vietnamese spoken line, embedded into the Veo prompt for correct lip-sync (no subtitles).",
  },
  videoGoalLabel: { vi: "Mục tiêu video", en: "Video Goal" },
  imageQuality: { vi: "Chất lượng ảnh", en: "Image Quality" },
  qualityStandard: { vi: "Standard · Nano Banana (rẻ + đẹp) ✓ khuyên dùng", en: "Standard · Nano Banana (cheap + good) ✓ recommended" },
  qualityPro: { vi: "Pro · Nano Banana Pro (giữ mặt tốt nhất, đắt hơn)", en: "Pro · Nano Banana Pro (best face lock, pricier)" },
  qualityHint: {
    vi: "Cả 2 đều là Gemini Nano Banana. Board giờ chỉ để xem nên Standard là đủ đẹp mà rẻ — khuyên dùng. Pro chỉ cần khi bạn muốn giữ mặt cực gắt.",
    en: "Both are Gemini Nano Banana. Boards are review-only now, so Standard is the sweet spot (cheap + good). Use Pro only when you need the strictest face lock.",
  },
  aspectRatio: { vi: "Tạo video theo khung hình", en: "Generate video in aspect ratio" },
  aspectRatioHint: {
    vi: "Khung của toàn bộ phần dựng: keyframe và video đều theo tỉ lệ này (1:1 dựng ngang 16:9 vì Veo không có 1:1). Ảnh bảng nhân vật và ảnh bối cảnh gốc vẫn ngang 16:9 vì là ảnh tham chiếu.",
    en: "The frame of the whole build: keyframes and videos both use this ratio (1:1 renders 16:9 since Veo has no 1:1). Character sheets and location plates stay 16:9 reference images.",
  },
  aspectLandscape: { vi: "Ngang 16:9 (YouTube)", en: "Landscape 16:9 (YouTube)" },
  aspectPortrait: { vi: "Dọc 9:16 (TikTok/Reels)", en: "Portrait 9:16 (TikTok/Reels)" },
  aspectSquare: { vi: "Vuông 1:1 (Feed)", en: "Square 1:1 (Feed)" },
  summary: { vi: "Tóm tắt", en: "Summary" },
  scenes: { vi: "cảnh", en: "scenes" },
  style: { vi: "phong cách", en: "style" },
  characters: { vi: "nhân vật", en: "character(s)" },
  products: { vi: "sản phẩm", en: "product(s)" },
  locations: { vi: "địa điểm", en: "location(s)" },
  refImageNote: {
    vi: "Ảnh tham chiếu sẽ được AI phân tích để tạo hình ảnh chính xác hơn",
    en: "Reference images will be analyzed by AI for visual consistency",
  },

  // Navigation
  back: { vi: "Quay lại", en: "Back" },
  next: { vi: "Tiếp tục", en: "Next" },
  generate: { vi: "Tạo Storyboard", en: "Generate Storyboard" },

  // Generating
  generating: { vi: "Đang tạo storyboard...", en: "Generating your storyboard..." },
  preparing: { vi: "Đang chuẩn bị...", en: "Preparing..." },
  analyzingImages: { vi: "Bước 1/5 — Đang phân tích ảnh tham chiếu...", en: "Step 1/5 — Analyzing reference images..." },
  creatingScenes: {
    vi: "Bước 2/5 — AI đang tạo kịch bản, nhân vật, phân cảnh...",
    en: "Step 2/5 — AI creating script, characters, scene breakdown...",
  },
  generatingCharSheet: {
    vi: "Đang tạo Character Sheet + từng frame 10s (nối liền mạch)...",
    en: "Generating Character Sheet + each 10s frame (chained)...",
  },
  generatingDone: {
    vi: "Sắp xong — đang tạo poster & hướng dẫn ghép video...",
    en: "Almost done — building poster & assembly guide...",
  },

  // How-to-use guide
  howToTitle: { vi: "Cách dùng (làm từng shot một)", en: "How to use (one shot at a time)" },
  howToStep1: {
    vi: "Mỗi shot làm RIÊNG 1 clip 10s. KHÔNG dán cả bảng lớn vào Veo.",
    en: "Each shot is its OWN 10s clip. Do NOT paste the big guide into Veo.",
  },
  howToStep2: {
    vi: "Dùng prompt JSON của từng cảnh trong Text-to-Video hoặc Ingredients/References. Chỉ cần 1 storyboard tổng để duyệt; không bắt buộc tạo keyframe AI cho từng cảnh.",
    en: "Use each scene's JSON prompt in Text-to-Video or Ingredients/References. One master storyboard is enough for review; AI keyframes are optional.",
  },
  howToStep3: {
    vi: "Bấm 'Copy' ở thẻ đó để lấy 'Prompt Veo đầy đủ' (1 khối liền — copy nguyên, không tách mục) → dán vào Veo → tạo clip.",
    en: "Click 'Copy' on that card for the full Veo prompt (one block — paste as-is) → paste into Veo → generate the clip.",
  },
  howToStep4: {
    vi: "Làm lần lượt Shot 1 → 2 → 3... rồi ghép các clip theo thứ tự (CapCut/ffmpeg). Bảng 'Hướng dẫn ghép' chỉ để tham khảo.",
    en: "Repeat for Shot 1 → 2 → 3... then stitch the clips in order (CapCut/ffmpeg). The 'assembly guide' is reference only.",
  },

  // Results
  generated: { vi: "đã tạo", en: "generated" },
  failed: { vi: "thất bại", en: "failed" },
  newStoryboard: { vi: "Tạo mới", en: "New" },
  segments: { vi: "đoạn", en: "segments" },
  downloadAll: { vi: "Tải tất cả (ZIP)", en: "Download all (ZIP)" },
  segmentsTitle: { vi: "Các shot ảnh và keyframe sạch", en: "Shot boards and clean keyframes" },
  segmentsHint: {
    vi: "Storyboard tổng dùng để duyệt bố cục. Tạo video bằng prompt JSON từng cảnh; ảnh nhân vật/bối cảnh đưa vào Ingredients/References nếu có. Nếu dùng Frames-to-Video, có thể crop miễn phí đúng ô cảnh từ bảng tổng; keyframe AI chỉ là tùy chọn.",
    en: "Use the master storyboard for layout review and each scene's JSON to generate video. Add character/location images through Ingredients/References. For Frames-to-Video, crop the matching panel from the master for free; AI keyframes are optional.",
  },
  dialogueLabel: { vi: "Lời thoại", en: "Dialogue" },
  actionLabel: { vi: "Hành động", en: "Action" },
  motionPrompt: { vi: "Prompt Veo đầy đủ (bám reference + negative)", en: "Full Veo prompt (reference-locked + negative)" },
  continuity: { vi: "Nối tiếp", en: "Continuity" },
  copyPrompt: { vi: "Copy prompt Veo (shot này)", en: "Copy Veo prompt (this shot)" },
  assemblyGuide: { vi: "Hướng dẫn ghép video (tài liệu — đừng dán cả vào Veo)", en: "Assembly guide (reference only — don't paste it all into Veo)" },
  noDesc: { vi: "Không có mô tả", en: "No description" },

  // Language toggle
  langLabel: { vi: "EN", en: "VI" },

  // Admin panel
  adminTitle: { vi: "Bảng điều khiển Admin", en: "Admin Control Panel" },
  adminPwPrompt: { vi: "Nhập mật khẩu admin", en: "Enter admin password" },
  adminPwPlaceholder: { vi: "Mật khẩu", en: "Password" },
  adminPwError: { vi: "Mật khẩu không đúng", en: "Incorrect password" },
  adminUnlock: { vi: "Mở khóa", en: "Unlock" },
  adminClose: { vi: "Đóng", en: "Close" },
  adminProviderLabel: { vi: "Nhà cung cấp AI", en: "AI Provider" },
  adminProviderHint: {
    vi: "Lựa chọn được lưu lại cho lần sau. OpenAI dùng GPT-6.1 Sol (kịch bản) + GPT-6 Luna (storyboard) + DALL-E 3 (ảnh), Gemini dùng Nano Banana / Nano Banana Pro (giữ khuôn mặt).",
    en: "Your choice is saved for next time. OpenAI uses GPT-6.1 Sol (script) + GPT-6 Luna (storyboard) + DALL-E 3 (images), Gemini uses Nano Banana / Nano Banana Pro (face lock).",
  },
  adminCurrentProvider: { vi: "Đang dùng", en: "Currently using" },
} as const;

// ─── Options ────────────────────────────────────────────────────────────────

const STYLE_OPTIONS: Record<Lang, { value: StoryboardStyle; label: string }[]> = {
  vi: [
    { value: "cinematic", label: "Điện ảnh" },
    { value: "realistic", label: "Chân thực" },
    { value: "commercial", label: "Quảng cáo (TVC)" },
    { value: "ugc", label: "UGC (quay điện thoại)" },
    { value: "product_showcase", label: "Trưng bày sản phẩm" },
    { value: "corporate_clean", label: "Doanh nghiệp / Brand" },
    { value: "anime", label: "Anime" },
    { value: "comic", label: "Truyện tranh" },
    { value: "watercolor", label: "Màu nước" },
    { value: "pencil_sketch", label: "Phác thảo chì" },
    { value: "noir", label: "Phim Noir" },
    { value: "3d_render", label: "3D Render" },
    { value: "pixel_art", label: "Pixel Art" },
  ],
  en: [
    { value: "cinematic", label: "Cinematic" },
    { value: "realistic", label: "Realistic" },
    { value: "commercial", label: "Commercial (TVC)" },
    { value: "ugc", label: "UGC (phone-shot)" },
    { value: "product_showcase", label: "Product Showcase" },
    { value: "corporate_clean", label: "Corporate / Brand" },
    { value: "anime", label: "Anime" },
    { value: "comic", label: "Comic Book" },
    { value: "watercolor", label: "Watercolor" },
    { value: "pencil_sketch", label: "Pencil Sketch" },
    { value: "noir", label: "Film Noir" },
    { value: "3d_render", label: "3D Render" },
    { value: "pixel_art", label: "Pixel Art" },
  ],
};

const GENRE_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    // ── Quảng cáo / thương mại ──
    { value: "advertising", label: "🎬 Quảng cáo / TVC" },
    { value: "product_demo", label: "🎬 Demo / Giới thiệu sản phẩm" },
    { value: "brand_film", label: "🎬 Phim thương hiệu" },
    { value: "luxury", label: "🎬 Phim thương hiệu xa xỉ (luxury)" },
    { value: "promo", label: "🎬 Khuyến mãi / Sale" },
    { value: "unboxing", label: "🎬 Đập hộp / Trải nghiệm (unboxing)" },
    // ── Thể loại phim / câu chuyện ──
    { value: "drama", label: "🎭 Chính kịch" },
    { value: "action", label: "🎭 Hành động" },
    { value: "comedy", label: "🎭 Hài" },
    { value: "sitcom", label: "🎭 Sitcom gia đình" },
    { value: "horror", label: "🎭 Kinh dị" },
    { value: "romance", label: "🎭 Tình cảm" },
    { value: "thriller", label: "🎭 Giật gân" },
    { value: "sci-fi", label: "🎭 Khoa học viễn tưởng" },
    { value: "fantasy", label: "🎭 Fantasy / Kỳ ảo" },
    { value: "historical", label: "🎭 Cổ trang / Lịch sử" },
    { value: "mythology", label: "🎭 Thần thoại" },
    { value: "animation", label: "🎭 Hoạt hình" },
    { value: "documentary", label: "🎭 Tài liệu" },
    { value: "mockumentary", label: "🎭 Tài liệu giả (mockumentary)" },
    { value: "music_video", label: "🎭 MV / Video âm nhạc" },
    { value: "kids", label: "🎭 Trẻ em" },
    // ── Tri thức / chuyên đề ──
    { value: "numerology", label: "📚 Thần số học" },
    { value: "health", label: "📚 Sức khoẻ" },
    { value: "psychology", label: "📚 Tâm lý" },
    { value: "life_wisdom", label: "📚 Đạo lý / Ngụ ngôn / Đạo làm người" },
    { value: "education", label: "📚 Giáo dục" },
    { value: "finance", label: "📚 Tài chính" },
    { value: "tech", label: "📚 Công nghệ" },
    // ── Lifestyle / thực hành ──
    { value: "cooking", label: "🍳 Món ăn / Nấu ăn" },
    { value: "fitness", label: "🍳 Thể hình / Tập luyện" },
    { value: "lifestyle", label: "🍳 Lifestyle / Đời sống" },
    { value: "travel", label: "🍳 Du lịch" },
    { value: "nature", label: "🌿 Thiên nhiên / Natural History" },
    { value: "sports", label: "🍳 Thể thao" },
  ],
  en: [
    { value: "advertising", label: "🎬 Advertising / TVC" },
    { value: "product_demo", label: "🎬 Product demo" },
    { value: "brand_film", label: "🎬 Brand film" },
    { value: "luxury", label: "🎬 Luxury brand film" },
    { value: "promo", label: "🎬 Promo / Sale" },
    { value: "unboxing", label: "🎬 Unboxing / Experience" },
    { value: "drama", label: "🎭 Drama" },
    { value: "action", label: "🎭 Action" },
    { value: "comedy", label: "🎭 Comedy" },
    { value: "sitcom", label: "🎭 Family sitcom" },
    { value: "horror", label: "🎭 Horror" },
    { value: "romance", label: "🎭 Romance" },
    { value: "thriller", label: "🎭 Thriller" },
    { value: "sci-fi", label: "🎭 Sci-Fi" },
    { value: "fantasy", label: "🎭 Fantasy" },
    { value: "historical", label: "🎭 Historical / Period" },
    { value: "mythology", label: "🎭 Mythology" },
    { value: "animation", label: "🎭 Animation" },
    { value: "documentary", label: "🎭 Documentary" },
    { value: "mockumentary", label: "🎭 Mockumentary" },
    { value: "music_video", label: "🎭 Music video" },
    { value: "kids", label: "🎭 Kids" },
    { value: "numerology", label: "📚 Numerology" },
    { value: "health", label: "📚 Health" },
    { value: "psychology", label: "📚 Psychology" },
    { value: "life_wisdom", label: "📚 Life wisdom / Parable" },
    { value: "education", label: "📚 Education" },
    { value: "finance", label: "📚 Finance" },
    { value: "tech", label: "📚 Technology" },
    { value: "cooking", label: "🍳 Food / Cooking" },
    { value: "fitness", label: "🍳 Fitness / Workout" },
    { value: "lifestyle", label: "🍳 Lifestyle" },
    { value: "travel", label: "🍳 Travel" },
    { value: "nature", label: "🌿 Nature / Natural History" },
    { value: "sports", label: "🍳 Sports" },
  ],
};

// Genres treated as product advertising → show the product brief.
const AD_GENRES = new Set([
  "advertising",
  "product_demo",
  "brand_film",
  "promo",
  "unboxing",
]);

// Topic-library genres (numerology / health) → drive the 5-beat framework and
// hide the product/story brief (their content comes from the topic library).
const TOPIC_GENRES = new Set(["numerology", "health", "psychology", "life_wisdom"]);

// Demonstration genres (cooking / fitness) → drive their own framework from the
// idea box (dish name / workout goal); no product or story brief needed.
const DEMO_GENRES = new Set(["cooking", "fitness"]);

const CUSTOM = "__custom__";

// ─── Tone / narration voice (dropdown) ──────────────────────────────────────
const TONE_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: "auto", label: "Tự động theo thể loại" },
    { value: "direct", label: "Ngắn, trực diện" },
    { value: "everyday", label: "Tự nhiên đời thường" },
    { value: "witty", label: "Đối đáp có duyên" },
    { value: "subtext", label: "Ẩn ý, tiết chế" },
    { value: "intense", label: "Kịch tính, dồn ép" },
    { value: "expert", label: "Chuyên gia, chính xác" },
    { value: "poetic", label: "Thơ và giàu hình ảnh" },
    { value: "live_commentary", label: "Bình luận trực tiếp" },
    { value: "commercial", label: "Quảng cáo trực diện" },
    { value: "cheerful", label: "Vui tươi, năng động" },
    { value: "emotional", label: "Cảm động, sâu lắng" },
    { value: "humorous", label: "Hài hước, vui nhộn" },
    { value: "luxury", label: "Sang trọng, cao cấp" },
    { value: "professional", label: "Chuyên nghiệp, tin cậy" },
    { value: "dramatic", label: "Kịch tính, gay cấn" },
    { value: "mysterious", label: "Bí ẩn, hồi hộp" },
    { value: "inspirational", label: "Truyền cảm hứng" },
    { value: "relatable", label: "Gần gũi, đời thường" },
    { value: "trendy", label: "Trẻ trung, bắt trend" },
    { value: "warm", label: "Ấm áp, tình cảm" },
    { value: "epic", label: "Hoành tráng, sử thi" },
    { value: CUSTOM, label: "Khác (tự nhập)" },
  ],
  en: [
    { value: "auto", label: "Auto by genre" },
    { value: "direct", label: "Short and direct" },
    { value: "everyday", label: "Natural everyday" },
    { value: "witty", label: "Witty turn-taking" },
    { value: "subtext", label: "Restrained subtext" },
    { value: "intense", label: "Intense and pressurised" },
    { value: "expert", label: "Expert and precise" },
    { value: "poetic", label: "Poetic and visual" },
    { value: "live_commentary", label: "Live commentary" },
    { value: "commercial", label: "Direct commercial" },
    { value: "cheerful", label: "Cheerful, energetic" },
    { value: "emotional", label: "Emotional, heartfelt" },
    { value: "humorous", label: "Humorous, fun" },
    { value: "luxury", label: "Luxurious, premium" },
    { value: "professional", label: "Professional, trustworthy" },
    { value: "dramatic", label: "Dramatic, intense" },
    { value: "mysterious", label: "Mysterious, suspenseful" },
    { value: "inspirational", label: "Inspirational, uplifting" },
    { value: "relatable", label: "Relatable, everyday" },
    { value: "trendy", label: "Youthful, trendy" },
    { value: "warm", label: "Warm, affectionate" },
    { value: "epic", label: "Epic, grand" },
    { value: CUSTOM, label: "Other (type your own)" },
  ],
};

// User-facing description for each dialogue tone (shown under the selector so the
// user knows what each style is).
const TONE_DESC: Record<string, { vi: string; en: string }> = {
  auto: { vi: "Tự động chọn theo thể loại.", en: "Auto-picked by genre." },
  direct: { vi: "Câu ngắn, đi thẳng vào ý, dứt khoát.", en: "Short sentences, straight to the point." },
  everyday: { vi: "Nói tự nhiên như đời thường, có ngập ngừng thật.", en: "Natural everyday speech with believable hesitation." },
  witty: { vi: "Đối đáp có duyên: gài — bẻ hướng — chốt, chừa nhịp phản ứng.", en: "Setup, misdirection and payoff, with reaction space." },
  subtext: { vi: "Ẩn ý, tiết chế — nghĩa nằm ở im lặng và cách né tránh.", en: "Restrained; meaning sits in silence and avoidance." },
  intense: { vi: "Kịch tính dồn ép, câu ngắn dần, nhấn trước tin quan trọng.", en: "Pressurised; turns shorten before the decisive beat." },
  expert: { vi: "Chuyên gia: thuật ngữ chính xác, nhân–quả rõ, nêu giới hạn.", en: "Precise terminology, clear cause→result, states limits." },
  poetic: { vi: "Thơ, giàu hình ảnh, nhịp thong thả, một mô-típ xuyên suốt.", en: "Image-rich, spacious cadence, one coherent motif." },
  live_commentary: { vi: "Bình luận trực tiếp, bám diễn biến, cao trào đúng lúc.", en: "Real-time commentary that tracks the live action." },
  commercial: { vi: "Quảng cáo: một thông điệp lợi ích, USP/brand/CTA rõ nhịp.", en: "One benefit message with clear USP/brand/CTA timing." },
  cheerful: { vi: "Vui tươi, năng lượng sáng, nhấn rõ, không gượng.", en: "Upbeat, bright energy, clear emphasis." },
  emotional: { vi: "Cảm động, sâu lắng, nhiều khoảng lặng, ẩn ý trước lời.", en: "Heartfelt and restrained, subtext before explanation." },
  humorous: { vi: "Hài hước vui nhộn: gài — lật — chốt nhanh, giữ nhịp cười.", en: "Quick setup–reversal–punchline, hold the laugh." },
  luxury: { vi: "Sang trọng: ít lời, tự tin nhẹ, khoảng nghỉ có kiểm soát.", en: "Few precise words, low-key confidence, measured pauses." },
  professional: { vi: "Chuyên nghiệp, chính xác, logic nhân–quả, không nói quá.", en: "Concise, accurate, cause→result, no overclaiming." },
  dramatic: { vi: "Gay cấn, câu ngắn dần, nhấn trước từ quan trọng.", en: "High-stakes, shortening turns, a pause before impact." },
  mysterious: { vi: "Bí ẩn, giấu thông tin, nhịp chậm có chủ đích.", en: "Withheld information, deliberate slow pacing." },
  inspirational: { vi: "Truyền cảm hứng: ngôn từ tích cực, cao trào cảm xúc thật.", en: "Uplifting, active language, an earned emotional lift." },
  relatable: { vi: "Gần gũi đời thường, phản hồi ngắn, không như quảng cáo.", en: "Everyday and relatable, never ad-like." },
  trendy: { vi: "Trẻ trung bắt trend, nhịp nhanh, ngôn ngữ mạng vừa phải.", en: "Youthful and social-native with a quick rhythm." },
  warm: { vi: "Ấm áp, tình cảm, chú ý lắng nghe, nhấn nhẹ.", en: "Gentle, attentive and warm, with soft emphasis." },
  epic: { vi: "Hoành tráng, sử thi, diễn đạt trang trọng, dứt khoát.", en: "Elevated, epic diction with decisive emphasis." },
  [CUSTOM]: { vi: "Tự nhập phong cách lời thoại của bạn.", en: "Type your own dialogue style." },
};

// English descriptor sent to the AI for each tone key.
const TONE_PROMPT: Record<string, string> = {
  auto: "",
  direct: "short direct sentences, one idea per turn, concrete verbs and decisive emphasis",
  everyday: "natural everyday phrasing, short-to-medium turns, believable hesitation and response",
  witty: "setup, misdirection and payoff through character-specific wording, with reaction space",
  subtext: "restrained lines whose meaning sits in avoidance, reply choice and silence; never narrate visible action",
  intense: "turns shorten as pressure rises, consequential verbs and a brief pause before decisive information; no constant shouting",
  expert: "precise terminology and clear cause-to-mechanism-to-result explanation; state limits and avoid unsupported certainty",
  poetic: "image-rich but concise phrasing, spacious cadence and one coherent motif",
  live_commentary: "track action in real time, name decisive changes accurately and raise intensity only at real peaks",
  commercial: "one benefit-led message, clear USP/brand/CTA timing and no feature-list recital",
  cheerful: "short upbeat lines, bright energy, clear emphasis, no forced excitement",
  emotional: "restrained heartfelt lines, natural pauses, subtext before explanation",
  humorous: "quick setup-reversal-punchline exchanges, hold reactions, no joke repetition",
  luxury: "few precise words, low-key confidence, measured pauses, no feature-list reading",
  professional: "concise accurate wording, clear pronunciation, cause-to-result logic, no unsupported claims",
  dramatic: "increasingly short high-stakes turns, controlled intensity, pause before consequential words, no constant shouting",
  mysterious: "withheld information, low directness, deliberate pauses, no explanatory monologues",
  inspirational: "clear active language, rising cadence, earned emphasis, no empty slogans",
  relatable: "natural everyday phrasing, short responses and believable hesitation, never ad-like",
  trendy: "compact conversational social-native language, quick rhythm, no disposable slang overload",
  warm: "gentle intimate phrasing, attentive replies, soft emphasis and natural breathing",
  epic: "elevated but concise diction, deliberate cadence and decisive emphasis, no inflated exposition",
};

const TONE_PROFILE_ALIAS: Record<string, DialogueStyleId> = {
  auto: "auto", direct: "direct", everyday: "everyday", witty: "witty",
  subtext: "subtext", intense: "intense", expert: "expert",
  inspirational: "inspirational", poetic: "poetic",
  live_commentary: "live_commentary", commercial: "commercial",
  cheerful: "everyday", emotional: "subtext", humorous: "witty",
  luxury: "subtext", professional: "expert", dramatic: "intense",
  mysterious: "subtext", relatable: "everyday", trendy: "direct",
  warm: "everyday", epic: "poetic", [CUSTOM]: "custom",
};

const NARRATOR_VOICE_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: "auto", label: "Tự động theo thể loại" },
    { value: "warm", label: "Ấm áp, gần gũi" },
    { value: "reflective", label: "Chiêm nghiệm, tiết chế" },
    { value: "documentary", label: "Tài liệu, đáng tin" },
    { value: "inspirational", label: "Truyền cảm hứng" },
    { value: "dramatic", label: "Kịch tính, có khoảng lặng" },
    { value: "expert", label: "Chuyên gia, rõ và chính xác" },
    { value: "commercial", label: "Quảng cáo, lợi ích rõ" },
    { value: "poetic", label: "Thơ, giàu hình ảnh" },
    { value: "sports", label: "Bình luận thể thao" },
    { value: CUSTOM, label: "Khác (tự nhập)" },
  ],
  en: [
    { value: "auto", label: "Auto by genre" },
    { value: "warm", label: "Warm and approachable" },
    { value: "reflective", label: "Reflective and restrained" },
    { value: "documentary", label: "Documentary and credible" },
    { value: "inspirational", label: "Inspirational" },
    { value: "dramatic", label: "Dramatic with pauses" },
    { value: "expert", label: "Expert, clear and precise" },
    { value: "commercial", label: "Commercial, benefit-led" },
    { value: "poetic", label: "Poetic and visual" },
    { value: "sports", label: "Sports commentary" },
    { value: CUSTOM, label: "Other (type your own)" },
  ],
};

const NARRATOR_VOICE_PROMPT: Record<string, string> = {
  auto: "follow the selected genre while keeping one stable recurring narrator voice",
  warm: "warm low-mid register, natural pace, gentle emphasis, welcoming pauses",
  reflective: "restrained low-mid register, measured pace, meaningful pauses, quiet emotional emphasis",
  documentary: "credible neutral register, steady pace, crisp diction, factual emphasis",
  inspirational: "clear rising energy, moderate pace, earned emphasis on action and possibility",
  dramatic: "controlled intensity, varied pace, pause before consequential words, never constant shouting",
  expert: "calm authoritative register, medium pace, precise terminology and pronunciation",
  commercial: "confident concise delivery, benefit-led emphasis, clear brand/USP/CTA pronunciation",
  poetic: "soft expressive cadence, spacious pauses, image-rich phrasing, no melodrama",
  sports: "responsive energetic cadence, pitch rises only at real peaks, exact name and score pronunciation",
};

// ─── Setting / location (dropdown) ──────────────────────────────────────────
const SETTING_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: "home", label: "Trong nhà / phòng khách" },
    { value: "kitchen", label: "Nhà bếp" },
    { value: "office", label: "Văn phòng" },
    { value: "cafe", label: "Quán cà phê" },
    { value: "store", label: "Cửa hàng / trung tâm thương mại" },
    { value: "studio", label: "Studio nền sạch" },
    { value: "urban_street", label: "Đường phố thành thị" },
    { value: "outdoor_nature", label: "Ngoài trời / thiên nhiên" },
    { value: "beach", label: "Bãi biển" },
    { value: "gym", label: "Phòng gym" },
    { value: "restaurant", label: "Nhà hàng" },
    { value: "classroom", label: "Lớp học" },
    { value: "countryside", label: "Nông thôn / làng quê" },
    { value: "night_city", label: "Thành phố về đêm" },
    { value: CUSTOM, label: "Khác (tự nhập)" },
  ],
  en: [
    { value: "home", label: "Home / living room" },
    { value: "kitchen", label: "Kitchen" },
    { value: "office", label: "Office" },
    { value: "cafe", label: "Cafe" },
    { value: "store", label: "Store / shopping mall" },
    { value: "studio", label: "Clean studio backdrop" },
    { value: "urban_street", label: "Urban street" },
    { value: "outdoor_nature", label: "Outdoors / nature" },
    { value: "beach", label: "Beach" },
    { value: "gym", label: "Gym" },
    { value: "restaurant", label: "Restaurant" },
    { value: "classroom", label: "Classroom" },
    { value: "countryside", label: "Countryside / village" },
    { value: "night_city", label: "City at night" },
    { value: CUSTOM, label: "Other (type your own)" },
  ],
};

const SETTING_PROMPT: Record<string, string> = {
  home: "indoors at home, a cozy living room",
  kitchen: "a modern home kitchen",
  office: "a modern office workspace",
  cafe: "a cozy cafe",
  store: "a retail store / shopping mall",
  studio: "a clean studio backdrop",
  urban_street: "a busy urban street",
  outdoor_nature: "outdoors in nature",
  beach: "a sunny beach",
  gym: "a modern fitness gym",
  restaurant: "a stylish restaurant",
  classroom: "a classroom",
  countryside: "the countryside / a village",
  night_city: "a city at night with neon lights",
};

// Number of 10-second segments to chain into the final video (Omni Flash = 10s/clip).
const SEGMENT_OPTIONS = [
  { value: "3", label: "3 (~30s)" },
  { value: "4", label: "4 (~40s)" },
  { value: "5", label: "5 (~50s)" },
  { value: "6", label: "6 (~60s)" },
  { value: "7", label: "7 (~70s)" },
  { value: "10", label: "10 (~100s)" },
  // Long videos are written in parts (first 8 clips, then 5 per request).
  { value: "12", label: "12 (~2 phút)" },
  { value: "15", label: "15 (~2 phút 30)" },
  { value: "18", label: "18 (~3 phút)" },
];

// FEATURE FLAG — the frame-mode ("keyframes per shot") UI. false = HIDE both the
// global control and the per-shot override, and LOCK the whole app to a SINGLE
// keyframe. The controls, state and manifest plumbing all stay in the code (the
// user asked to hide, not delete); flip to true to bring them back. While false,
// buildResultManifest forces frameModeDefault "single" + no per-shot overrides so
// no stale state can leak a two-frame shot.
const SHOW_FRAME_MODE_CONTROLS = false;

// Per-shot manual frame-mode override. "auto" follows the PROJECT-WIDE frame
// mode chosen at the top (default single); the other two force this one shot. §6.2.
const FRAME_MODE_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: "auto", label: "Khung: theo mặc định chung" },
    { value: "start", label: "Khung: 1 ảnh" },
    { value: "start_end", label: "Khung: 2 ảnh (đầu+cuối)" },
  ],
  en: [
    { value: "auto", label: "Frames: project default" },
    { value: "start", label: "Frames: 1" },
    { value: "start_end", label: "Frames: 2 (start+end)" },
  ],
};

// Per-shot cross-shot chain override: "auto" follows the continuity policy
// (chain only when the shot continues the previous one in the same place);
// "on"/"off" force it. §6.2.
const CHAIN_MODE_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: "auto", label: "Nối cảnh: Tự động" },
    { value: "on", label: "Nối cảnh: Bật" },
    { value: "off", label: "Nối cảnh: Tắt" },
  ],
  en: [
    { value: "auto", label: "Chain: Auto" },
    { value: "on", label: "Chain: On" },
    { value: "off", label: "Chain: Off" },
  ],
};

const VIDEO_GOAL_OPTIONS: Record<Lang, { value: VideoGoal; label: string }[]> = {
  vi: [
    { value: "marketing_general", label: "Marketing tổng quát" },
    { value: "product_ad", label: "Quảng cáo sản phẩm" },
    { value: "promo_sale", label: "Khuyến mãi / Sale" },
    { value: "brand_story", label: "Câu chuyện thương hiệu" },
    { value: "social_short", label: "Video ngắn TikTok/Reels" },
    { value: "testimonial", label: "Khách hàng review (testimonial)" },
    { value: "storytelling", label: "Kể chuyện" },
    { value: "review", label: "Review / Đánh giá" },
    { value: "educational", label: "Giáo dục / Hướng dẫn" },
    { value: "numerology", label: "Thần số học (Hook→Giải mã→CTA)" },
    { value: "health", label: "Sức khoẻ (Vấn đề→Đồng hành→CTA)" },
    { value: "psychology", label: "Tâm lý (Gọi tên→Cơ chế→Chuyển hoá)" },
    { value: "documentary_story", label: "Tài liệu (Quan sát→Câu hỏi→Đúc kết)" },
    { value: "cooking", label: "Món ăn (Money shot→Các bước→Lưu)" },
    { value: "fitness", label: "Thể hình (Mục tiêu→Động tác→Lưu)" },
  ],
  en: [
    { value: "marketing_general", label: "General marketing" },
    { value: "product_ad", label: "Product ad" },
    { value: "promo_sale", label: "Promo / Sale" },
    { value: "brand_story", label: "Brand story" },
    { value: "social_short", label: "TikTok/Reels short" },
    { value: "testimonial", label: "Customer testimonial" },
    { value: "storytelling", label: "Storytelling" },
    { value: "review", label: "Review / Testimonial" },
    { value: "educational", label: "Educational / How-to" },
    { value: "numerology", label: "Numerology (Hook→Insight→CTA)" },
    { value: "health", label: "Health (Problem→Companion→CTA)" },
    { value: "psychology", label: "Psychology (Name it→Mechanism→Reframe)" },
    { value: "documentary_story", label: "Documentary (Observe→Question→Takeaway)" },
    { value: "cooking", label: "Food (Money shot→Steps→Save)" },
    { value: "fitness", label: "Fitness (Goal→Moves→Save)" },
  ],
};

// ─── Description presets (dropdown instead of free typing) ──────────────────
// FORCE_REF = "lock onto the uploaded reference photo for sync" — the option
// the user picks so the tool reproduces the ref image exactly instead of
// inventing from text.
const FORCE_REF = "__force_ref__";

// Character references stay image-only. The uploaded pixels already define
// the person, so FORCE_REF must not inject a second prose description.
const FORCE_TEXT = {
  character: "",
  product:
    "Use the uploaded product photo as the ABSOLUTE source of truth — reproduce the exact same product identically (same shape, colour, material, branding); do not redesign or swap it.",
  background:
    "Use the uploaded interior photo as the ABSOLUTE source of truth — reproduce the exact same location identically (same cabinets, colours, layout, window, appliances); do not invent a different place.",
} as const;

const CHAR_APPR_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: FORCE_REF, label: "🔒 Đồng bộ tuyệt đối với ảnh đã tải (khuyên dùng)" },
    { value: "glowup", label: "Giữ nhận diện, làm đẹp tự nhiên" },
    { value: "exact", label: "Giữ nguyên 100% như ảnh" },
    { value: "businessman", label: "Doanh nhân lịch lãm" },
    { value: "homecook", label: "Nội trợ / đầu bếp thân thiện" },
    { value: "athletic", label: "Năng động, khỏe khoắn" },
    { value: CUSTOM, label: "Khác (tự nhập)" },
  ],
  en: [
    { value: FORCE_REF, label: "🔒 Lock to uploaded photo (recommended)" },
    { value: "glowup", label: "Keep identity, natural glow-up" },
    { value: "exact", label: "Keep exactly as the photo" },
    { value: "businessman", label: "Polished businessman" },
    { value: "homecook", label: "Friendly home cook" },
    { value: "athletic", label: "Energetic, fit & healthy" },
    { value: CUSTOM, label: "Other (type your own)" },
  ],
};
const CHAR_APPR_PROMPT: Record<string, string> = {
  glowup: "natural, friendly and camera-ready; keep the real identity from the reference photo",
  exact: "reproduce the person exactly as in the reference photo, no restyling",
  businessman: "polished, well-groomed, smart-casual businessman look",
  homecook: "warm, friendly home cook / homemaker look",
  athletic: "energetic, fit and healthy look",
};

const PROD_DESC_OPTIONS: Record<Lang, { value: string; label: string }[]> = {
  vi: [
    { value: FORCE_REF, label: "🔒 Đồng bộ tuyệt đối với ảnh sản phẩm (khuyên dùng)" },
    { value: "premium", label: "Cao cấp, bóng bẩy" },
    { value: "natural", label: "Mộc mạc, tự nhiên" },
    { value: CUSTOM, label: "Khác (tự nhập)" },
  ],
  en: [
    { value: FORCE_REF, label: "🔒 Lock to uploaded product photo (recommended)" },
    { value: "premium", label: "Premium, glossy" },
    { value: "natural", label: "Natural, rustic" },
    { value: CUSTOM, label: "Other (type your own)" },
  ],
};
const PROD_DESC_PROMPT: Record<string, string> = {
  premium: "premium, glossy, high-end product presentation",
  natural: "natural, rustic, authentic product presentation",
};

// (BG_DESC_OPTIONS/BG_DESC_PROMPT removed — location is now per-segment upload,
//  no free-text description dropdown.)

// Resolve a description dropdown selection into the text fed to the AI.
// Downscale a rendered board (data URI) to a compact JPEG base64 so it can be
// sent back to the server as a wardrobe/look ANCHOR without bloating the request
// body. Returns null on any failure (we then just skip the anchor — the text
// wardrobe lock still applies). Never hangs.
/** Vietnamese title → readable ASCII slug for export filenames:
 * "Cái ôm đúng lúc" → "cai-om-dung-luc" (instead of "C_i__m__ng_l_c"). */
function toAsciiSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, (c) => (c === "đ" ? "d" : "D"))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toAnchorBase64(uri: string, max = 1024, quality = 0.8): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(null);
    let settled = false;
    const done = (v: string | null) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const img = new Image();
    const timer = setTimeout(() => done(null), 10000);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const cx = canvas.getContext("2d");
        if (!cx) return done(null);
        cx.imageSmoothingEnabled = true;
        cx.imageSmoothingQuality = "high";
        cx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const out = canvas.toDataURL("image/jpeg", quality);
        done(out.split(",")[1] ?? null);
      } catch {
        done(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(null);
    };
    img.src = uri;
  });
}

/**
 * Normalise every reference image to a small JPEG before it travels to the
 * server. Uploaded photos are already ~1024px, but studio-generated portraits
 * come back full size (up to 2048px, quality 93) and are used raw — three of
 * them blow past Vercel's hard ~4.5 MB request-body cap, so the platform
 * rejects the whole Server Action before our code runs (the opaque "Server
 * Components render" error). Downscaling here keeps every reference tiny so all
 * of them fit, instead of silently dropping some. Never hangs (toAnchorBase64
 * has an onerror + 10s timeout); on failure it keeps the original.
 */
async function downscaleRefImages(refs: ImageReference[]): Promise<ImageReference[]> {
  const out: ImageReference[] = [];
  for (const ref of refs) {
    const imgs: string[] = [];
    for (const b64 of ref.images) {
      const uri = b64.startsWith("data:") ? b64 : `data:image/jpeg;base64,${b64}`;
      const small = await toAnchorBase64(uri, 1024, 0.82);
      imgs.push(small ?? b64);
    }
    if (imgs.length > 0) out.push({ ...ref, images: imgs });
  }
  return out;
}

function resolveDesc(
  sel: string,
  custom: string,
  map: Record<string, string>,
  forceText: string
): string {
  if (sel === FORCE_REF) return forceText;
  if (sel === CUSTOM) return custom.trim();
  return sel ? map[sel] ?? "" : "";
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface CharacterEntry {
  name: string;
  role: string;
  appearance: string;
  heightCm?: string;
  bodyType: "slim" | "standard" | "stocky";
  /** True when this character is a child (khoá độ tuổi trẻ em). */
  isChild?: boolean;
  images: UploadedImage[];
  /** Nano Flow: user declared this person has a real reference photo that will
   * be attached in the extension (no in-app upload). Keep identity image-only. */
  hasRealPhoto?: boolean;
  /** Fashion affiliate: the clothes this character wears to sell them. */
  outfit?: OutfitDraft;
  /** Makeup: story decides (auto), bare face, or natural makeup. */
  makeup?: MakeupMode;
}

/** 💄 Makeup choice for one character (children never wear makeup, so it is hidden for them). */
function MakeupPicker(props: { lang: Lang; value: MakeupMode; onChange: (mode: MakeupMode) => void }) {
  const { lang, value, onChange } = props;
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={lang === "vi" ? "Trang điểm" : "Makeup"}>
      <span className="text-xs font-medium text-muted-foreground">💄 {lang === "vi" ? "Trang điểm:" : "Makeup:"}</span>
      {(["auto", "none", "natural"] as MakeupMode[]).map((mode) => (
        <button
          key={mode}
          type="button"
          onClick={() => onChange(mode)}
          aria-pressed={value === mode}
          className={cn(
            "rounded-full border px-2.5 py-1 text-xs",
            value === mode ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary/50"
          )}
        >
          {MAKEUP_LABEL[mode][lang]}
        </button>
      ))}
    </div>
  );
}

/** Who a text-only character is when the clothes they sell say so. */
const GROUP_PERSON: Record<WearerGroup, string> = {
  woman: "adult woman",
  man: "adult man",
  girl: "young girl (child)",
  boy: "young boy (child)",
};

/** A character's attached clothes as an outfit product that character wears. */
function outfitProductEntry(wearer: string, outfit: OutfitDraft, taken: Set<string>): ProductEntry {
  const fills = outfit.analysis ? resolveFills(outfit.analysis, outfit.group, outfit.edits) : {};
  const base = outfit.name.trim() || `Trang phục của ${wearer}`;
  // Matching outfits (mẹ & bé) may share a name; each wearer needs its own item.
  const name = taken.has(base.toLowerCase()) ? `${base} (${wearer})` : base;
  taken.add(name.toLowerCase());
  const link = normalizeShopLink(outfit.link);
  const fashion: CharacterOutfit = {
    wearer,
    group: outfit.group,
    name,
    ...(link ? { link } : {}),
    analysis: outfit.analysis,
    fills,
    imageCount: outfit.images.length,
  };
  return {
    name,
    description: outfitCostumeText(fashion).slice(0, 400),
    images: outfit.images.slice(0, 4),
    ...(link ? { link } : {}),
    kind: "outfit",
    wornBy: wearer,
    placement: outfit.placement,
    fashion,
  };
}

const BODY_TYPE_TEXT: Record<CharacterEntry["bodyType"], string> = {
  slim: "slim build",
  standard: "standard proportional build",
  stocky: "stocky/full build",
};

const BODY_TYPE_LABEL: Record<CharacterEntry["bodyType"], Record<Lang, string>> = {
  slim: { vi: "Gầy", en: "Slim" },
  standard: { vi: "Chuẩn", en: "Standard" },
  stocky: { vi: "Mập / đậm người", en: "Stocky / full" },
};

interface ProductEntry {
  name: string;
  description: string;
  images: UploadedImage[];
  /** Placement (any genre): shop link, kind, wearer and how it appears. */
  link?: string;
  kind?: PlacementKind;
  wornBy?: string;
  placement?: PlacementMode;
  /** Fashion outfit details (garment slots + app-styled pieces). */
  fashion?: CharacterOutfit;
}

interface BackgroundEntry {
  name: string;
  description: string;
  images: UploadedImage[];
  /** Cách 1 (upload mode) — 1-based 10s shot numbers this place is assigned to. */
  sceneIndices?: number[];
  /** Set when this place is a saved room from the location library. */
  presetRoomId?: string;
}

type Phase = "input" | "generating" | "script" | "result";

type CachedStoryboardPlan = {
  breakdown: StoryboardGenerationOutput;
  analysis: StoryboardAnalysis;
  videoPrompt: string;
  warnings: string[];
};

type ExportRepairProgress = {
  before: number;
  after: number;
  fixed: number;
  percent: number;
  status: "deterministic" | "improved" | "clean" | "no_progress";
};

function blockingFindingCount(report: SemanticValidationReport | null | undefined): number {
  return (report?.findings ?? []).filter(
    (finding) => finding.severity === "critical" || finding.severity === "high"
  ).length;
}

/** Identity of the current continuity blockers: an override applies to exactly this set. */
function continuityGateSignature(report: SemanticValidationReport | null | undefined): string {
  return assessContinuityExportGate(report).findings
    .map((finding) => [finding.code, finding.segment_number ?? "", finding.message].join("|"))
    .sort()
    .join("\n");
}

/** Script-supervisor log as a plain text file for the ZIP. */
function continuityLogText(manifest: { continuity?: { world_keys: Record<string, string>; log: Array<{ shot_index: number; location_id: string; camera_path: string; camera_locked: boolean; end_frame?: boolean; moves: string[]; touched: string[]; stays: string[]; new_elements: string[]; repairs: string[]; findings: string[] }> } }): string {
  const c = manifest.continuity;
  if (!c) return "";
  const lines: string[] = [
    "SỔ LIÊN TỤC — THƯ KÝ TRƯỜNG QUAY (continuity log)",
    "World Key được dán y nguyên vào ảnh bối cảnh, mọi keyframe và mọi video của cùng bối cảnh.",
    "",
  ];
  for (const [loc, key] of Object.entries(c.world_keys)) lines.push(`== ${loc} ==`, key, "");
  for (const row of c.log) {
    lines.push(`--- SHOT ${String(row.shot_index).padStart(2, "0")} · ${row.location_id} ---`);
    lines.push(`Máy quay: ${row.camera_path || "—"}${row.camera_locked ? " (đã khóa khung mở đầu: không dí cận rồi kéo rộng lại)" : ""}`);
    if (row.end_frame) lines.push("Khung cuối: có — video quay từ khung đầu đến khung cuối để đồ vật dừng đúng chỗ");
    lines.push(`Đạo cụ di chuyển: ${row.moves.length ? "" : "không có"}`);
    for (const m of row.moves) lines.push(`  • ${m}`);
    if (row.touched.length) {
      lines.push("Chạm nhưng không di chuyển:");
      for (const t of row.touched) lines.push(`  • ${t}`);
    }
    lines.push(`Đứng yên cả clip: ${row.stays.join(", ") || "—"}`);
    if (row.new_elements.length) lines.push(`Yếu tố mới so với shot trước: ${row.new_elements.join(", ")}`);
    if (row.repairs.length) {
      lines.push("Đã tự sửa trong sổ trạng thái:");
      for (const r of row.repairs) lines.push(`  • ${r}`);
    }
    lines.push(row.findings.length ? `Lỗi còn lại: ${row.findings.join(" | ")}` : "Lỗi còn lại: không");
    lines.push("");
  }
  return lines.join("\n");
}

function exportRepairSignature(report: SemanticValidationReport | null | undefined): string {
  return (report?.findings ?? [])
    .filter((finding) => finding.severity === "critical" || finding.severity === "high")
    .map((finding) => [finding.code, finding.scope, finding.segment_number ?? "", finding.character ?? "", finding.message, finding.evidence ?? ""].join("|"))
    .sort()
    .join("\n");
}

// ─── Per-project workspace ───────────────────────────────────────────────────
// The entire state of ONE project (brief, characters, products, generated
// storyboard, exports…) lives inside this component. React keeps every
// useState isolated per mounted instance, so rendering this once per tab gives
// five completely independent projects — each with its own "Tạo storyboard"
// button — without sharing any state. The multi-tab shell is GenerateClient
// (defined at the bottom of this file); this used to be GenerateClient itself.

function ProjectWorkspace() {
  const [lang, setLang] = useState<Lang>("vi");
  const [phase, setPhase] = useState<Phase>("input");
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [result, setResult] = useState<StoryboardResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedJson, setCopiedJson] = useState<string | null>(null);

  // Kept after a build so any board can be reviewed and re-rendered on demand
  // (the quality-review/redo gate) without rebuilding the whole storyboard.
  const [genInput, setGenInput] = useState<StoryboardGenerationInput | null>(null);
  const [genAnalysis, setGenAnalysis] = useState<StoryboardAnalysis | null>(null);
  const [regenTarget, setRegenTarget] = useState<number | "master" | "thumbnail" | null>(null);
  const [keyframeBusy, setKeyframeBusy] = useState<number | null>(null);
  // Per-board failure reasons, keyed by "seg-<index>" / "master".
  const [boardErrors, setBoardErrors] = useState<Record<string, string>>({});

  // Script-review phase: the editable breakdown + carried plan data.
  const [draft, setDraft] = useState<StoryboardGenerationOutput | null>(null);
  const [planWarnings, setPlanWarnings] = useState<string[]>([]);
  const [exportAttempted, setExportAttempted] = useState(false);
  const [exportCheckVersion, setExportCheckVersion] = useState(0);
  const [exportRepairTarget, setExportRepairTarget] = useState<number | "all" | null>(null);
  const [exportRepairProgress, setExportRepairProgress] = useState<ExportRepairProgress | null>(null);
  const [attemptedExportRepairSignatures, setAttemptedExportRepairSignatures] = useState<string[]>([]);
  // Explicit "export anyway" for the current continuity blockers only; a new
  // set of blockers (after a repair or regeneration) locks the export again.
  const [continuityOverrideSignature, setContinuityOverrideSignature] = useState<string | null>(null);
  // Continuity end frames (opt-in): shots where a hand moves a prop get an END
  // keyframe and a start → end video, pinning where the prop ends up.
  const [continuityEndFrames, setContinuityEndFrames] = useState(false);
  // Browser-page-only cache: identical inputs reuse the finished text plan
  // instead of paying for the script + Context IR + storyboard calls again.
  const planCacheRef = useRef(new StoryboardPlanCache<CachedStoryboardPlan>(3));
  // Phase-A results (script + locked context) by the same fingerprint, so a
  // retry after a failed storyboard step does not pay for them again.
  const planPrepCacheRef = useRef(new StoryboardPlanCache<StoryboardPlanPrep>(3));
  // Per-scene AI rewrite in the script editor (index being rewritten, or null).
  const [rewriteTarget, setRewriteTarget] = useState<number | null>(null);

  // ─── Topic library (Google Sheet: numerology / health scripts) ──
  const [topicCats, setTopicCats] = useState<TopicCategory[]>([]);
  const [topicType, setTopicType] = useState("");
  const [topicItemId, setTopicItemId] = useState("");
  const [topicError, setTopicError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getTopicLibrary().then((r) => {
      if (!alive) return;
      if (r.success) setTopicCats(r.data.categories);
      else setTopicError(r.error);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Set when reference images were handed off from the Image Studio.
  const [fromStudio, setFromStudio] = useState(false);

  // ─── Admin: AI Provider Switch ──────────────────────────────────
  // Default OpenAI. Nano Flow no longer generates images in this app (photos
  // are attached in the extension), so the old "Gemini for face lock" reason no
  // longer applies — the whole script + storyboard text pipeline runs on OpenAI.
  const [provider, setProvider] = useState<AIProvider>("openai");
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState(false);

  // ─── Numerology script tone: inspiring + sharp behavioral analysis (both),
  // or lean fully one way. Default "balanced" (both). Persisted. ──
  const [numerologyStyle, setNumerologyStyle] = useState<
    "inspirational" | "analytical" | "balanced"
  >("balanced");
  // Hook mode: "situation" (default) opens on a real-life scene with NO numbers
  // (the number is revealed at beat 3); "number_callout" is the legacy
  // number-first hook for retargeting followers. Persisted.
  const [numerologyHookMode, setNumerologyHookModeState] = useState<
    "situation" | "number_callout"
  >("situation");
  const setNumerologyHookMode = (m: "situation" | "number_callout") => {
    setNumerologyHookModeState(m);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("sb_numerology_hook_mode", m);
    }
  };

  // ─── Script model (default OpenAI — the whole text pipeline is on OpenAI now:
  // GPT-6.1 Sol writes the creative script; GPT-6 Luna builds the storyboard
  // JSON (src/lib/ai/openai-models.ts). Claude
  // Opus timed out too often on the 60s script budget. Still switchable via the
  // hidden panel (double-click the title, passcode 2502). ──
  const [scriptProvider, setScriptProvider] = useState<AIProvider>("openai");
  const [modelPanelOpen, setModelPanelOpen] = useState(false);
  const [modelUnlocked, setModelUnlocked] = useState(false);
  const [modelPw, setModelPw] = useState("");
  const [modelPwError, setModelPwError] = useState(false);

  // Load saved provider choice on mount
  useEffect(() => {
    // Key bumped to _v3 so an older saved "gemini" no longer overrides the new
    // OpenAI default (Nano Flow: no in-app image gen, so no Gemini requirement).
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem("sb_ai_provider_v3")
        : null;
    if (saved === "gemini" || saved === "openai") {
      setProvider(saved);
    }
    // Default script writer is Claude Opus 4.8; a saved manual choice (any of
    // claude/openai/gemini) still overrides it.
    // Key bumped to _v3 so an older saved "claude" no longer overrides the new
    // OpenAI default (Opus kept timing out on the 60s script budget).
    const savedScript =
      typeof window !== "undefined"
        ? window.localStorage.getItem("sb_script_provider_v3")
        : null;
    if (savedScript === "gemini" || savedScript === "openai" || savedScript === "claude") {
      setScriptProvider(savedScript);
    }
    const savedStyle =
      typeof window !== "undefined"
        ? window.localStorage.getItem("sb_numerology_style")
        : null;
    if (savedStyle === "inspirational" || savedStyle === "analytical" || savedStyle === "balanced") {
      setNumerologyStyle(savedStyle);
    }
    const savedHookMode =
      typeof window !== "undefined"
        ? window.localStorage.getItem("sb_numerology_hook_mode")
        : null;
    if (savedHookMode === "situation" || savedHookMode === "number_callout") {
      setNumerologyHookModeState(savedHookMode);
    }
  }, []);

  const switchNumerologyStyle = (s: "inspirational" | "analytical" | "balanced") => {
    setNumerologyStyle(s);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("sb_numerology_style", s);
    }
  };

  const switchScriptProvider = (p: AIProvider) => {
    setScriptProvider(p);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("sb_script_provider_v3", p);
    }
  };

  const switchProvider = (p: AIProvider) => {
    setProvider(p);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("sb_ai_provider_v3", p);
    }
  };

  const checkModelPassword = () => {
    if (modelPw === "2502") {
      setModelUnlocked(true);
      setModelPwError(false);
      setModelPw("");
    } else {
      setModelPwError(true);
    }
  };

  const checkPassword = () => {
    if (pwInput === "25021987") {
      setAdminUnlocked(true);
      setPwError(false);
      setPwInput("");
    } else {
      setPwError(true);
    }
  };

  const closeAdmin = () => {
    setShowAdmin(false);
    setAdminUnlocked(false);
    setPwInput("");
    setPwError(false);
  };

  const L = (key: keyof typeof t) => {
    const val = t[key];
    if (typeof val === "object" && "vi" in val && "en" in val) {
      return val[lang] as string;
    }
    return String(val);
  };

  // Step 1: Story
  const [storyIdea, setStoryIdea] = useState("");
  const [scriptTreatment, setScriptTreatment] = useState<"preserve" | "polish">("polish");
  const [showWritersRoom, setShowWritersRoom] = useState(false);
  // "Bé cưng viral": the active family-reel config (null = off), the kid's
  // optional photo, a fresh writers' room seed and the one-click build flag.
  const [cuteKids, setCuteKids] = useState<CuteKidsConfig | null>(null);
  const [cuteKidsPhoto, setCuteKidsPhoto] = useState<UploadedImage[]>([]);
  // "Chuyện nhà": an educational family drama (couples / in-laws), 6–18 clips.
  const [familyDrama, setFamilyDrama] = useState<FamilyDramaConfig | null>(null);
  // "Chuyện công sở": an educational workplace-culture drama (managers / employees), 6–18 clips.
  const [officeDrama, setOfficeDrama] = useState<OfficeDramaConfig | null>(null);
  // "Lời xưa – Chuyện nay": one timeless saying told as a short modern story, 4–12 clips.
  const [quoteStory, setQuoteStory] = useState<QuoteStoryConfig | null>(null);
  // "Câu chuyện sản phẩm": an honest affiliate story for one product (pain → solution → result), 2–8 clips.
  const [productStory, setProductStory] = useState<ProductStoryConfig | null>(null);
  const [roomSeed, setRoomSeed] = useState<{ key: number; idea: string } | null>(null);
  const [autoGenerate, setAutoGenerate] = useState(false);
  const [voiceOverEnabled, setVoiceOverEnabled] = useState(false);
  const [characterDialogueEnabled, setCharacterDialogueEnabled] = useState(true);
  // Legacy state name retained so existing code/data remains compatible. In
  // the new menu it means only "use role labels, not personal given names".
  const [anonymousNarration, setAnonymousNarration] = useState(false);
  const [narratorVoiceSel, setNarratorVoiceSel] = useState("auto");
  const [narratorVoiceCustom, setNarratorVoiceCustom] = useState("");
  const [contentSubtype, setContentSubtype] = useState("");
  const [cameraProfileCustom, setCameraProfileCustom] = useState("");
  // Product-ad shooting mode (ad genres): who is on screen, product category and
  // the product shot style. The style is a hard camera contract end to end.
  const [productPresence, setProductPresence] = useState<PresenceMode>("with_characters");
  const [productCategory, setProductCategory] = useState<ProductCategoryId | "auto">("auto");
  const [productShotStyle, setProductShotStyle] = useState<ProductShotStyleId | "auto">("auto");
  const [productStyleNotes, setProductStyleNotes] = useState("");
  const [voiceRole, setVoiceRole] = useState("auto");
  const [voicePitch, setVoicePitch] = useState("auto");
  const [voicePace, setVoicePace] = useState("auto");
  const [voiceWpm, setVoiceWpm] = useState("");
  const [voiceEnergy, setVoiceEnergy] = useState("auto");
  const [voiceVariation, setVoiceVariation] = useState("auto");
  const [voiceArticulation, setVoiceArticulation] = useState("auto");
  const [voicePauseStyle, setVoicePauseStyle] = useState("auto");
  const [voiceEmphasis, setVoiceEmphasis] = useState("auto");
  const [pronunciationGuide, setPronunciationGuide] = useState("");
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [ambienceEnabled, setAmbienceEnabled] = useState(true);
  const [foleyEnabled, setFoleyEnabled] = useState(true);
  const [genre, setGenre] = useState("advertising");
  // Simple layout (default): pick a kind of video first, see only what it needs.
  const ui = useSimpleUi();
  const simpleUi = ui.simple;
  const videoKind = ui.kind;
  // Simple layout: leaving the product-story mode turns its contract off, so a plain ad never inherits it.
  useEffect(() => {
    if (simpleUi && videoKind && videoKind !== "product") setProductStory(null);
  }, [simpleUi, videoKind]);
  const activeGenreProfile = genreProductionProfile(genre as Genre);
  const filteredToneOptions = TONE_OPTIONS[lang].filter((option) =>
    activeGenreProfile.allowed_dialogue_styles.includes(
      TONE_PROFILE_ALIAS[option.value] ?? "custom"
    )
  );
  const filteredNarratorOptions = NARRATOR_VOICE_OPTIONS[lang].filter((option) =>
    activeGenreProfile.allowed_narrator_styles.includes(
      (option.value === CUSTOM ? "custom" : option.value) as NarratorVoiceStyleId
    )
  );
  const filteredDirectingOptions = CREATIVE_DIRECTING_OPTIONS.filter((option) =>
    activeGenreProfile.allowed_camera_profiles.includes(option.value)
  );
  const steps = t.steps[lang].map((label, index) =>
    genre === "cooking" && index === 2
      ? lang === "vi"
        ? "Công thức & thành phẩm"
        : "Recipe & finished dish"
      : label
  );
  // Setting & tone are now dropdown-driven (with a custom free-text option).
  const [settingSel, setSettingSel] = useState("");
  const [settingCustom, setSettingCustom] = useState("");
  // Free-text set request ("phố Hàng Bông, Hà Nội…") + chosen set style.
  const [setRequest, setSetRequest] = useState("");
  const [setStyleId, setSetStyleId] = useState("");
  const [toneSel, setToneSel] = useState("");
  const [toneCustom, setToneCustom] = useState("");
  // Product / TVC brief
  const [productName, setProductName] = useState("");
  const [sellingPoints, setSellingPoints] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [keyMessage, setKeyMessage] = useState("");
  const [callToAction, setCallToAction] = useState("");
  const [affiliateDuration, setAffiliateDuration] = useState<15 | 20 | 30>(20);
  const [affiliateVideoStyle, setAffiliateVideoStyle] = useState<AffiliateVideoStyle>("problem_solution");
  const [affiliateVerifiedUses, setAffiliateVerifiedUses] = useState("");
  const [affiliateVerifiedClaims, setAffiliateVerifiedClaims] = useState("");
  const [affiliateDisclosure, setAffiliateDisclosure] = useState("Nội dung có liên kết tiếp thị / affiliate.");
  const [productIR, setProductIR] = useState<ProductIR | null>(null);
  const [productAnalyzing, setProductAnalyzing] = useState(false);
  const [productAnalysisError, setProductAnalysisError] = useState<string | null>(null);
  // Story / film brief
  const [mainCharacter, setMainCharacter] = useState("");
  const [centralConflict, setCentralConflict] = useState("");

  const isAdGenre = AD_GENRES.has(genre);
  const isAffiliateMode = genre === "advertising" && contentSubtype === "affiliate_short";
  // People-free product shoots need the real product photos in-app (they are the
  // only subject of every frame), so the uploader is shown for them too.
  const productShootActive = isAdGenre;
  const peopleFreeShoot = isAdGenre && productPresence !== "with_characters";

  // Resolve dropdown selection (or custom text) into the value sent to the AI.
  const effectiveSetting = composeSettingRequest({
    place:
      settingSel === CUSTOM
        ? settingCustom.trim()
        : settingSel
          ? SETTING_PROMPT[settingSel] ?? ""
          : "",
    request: setRequest,
    styleId: setStyleId,
  });
  const effectiveTone =
    toneSel === CUSTOM
      ? toneCustom.trim()
      : toneSel
        ? TONE_PROMPT[toneSel] ?? ""
        : "";
  const effectiveNarratorVoice =
    narratorVoiceSel === CUSTOM
      ? narratorVoiceCustom.trim()
      : NARRATOR_VOICE_PROMPT[narratorVoiceSel] ?? "";

  // Step 2: Characters
  const [characters, setCharacters] = useState<CharacterEntry[]>([]);
  // Whether a reusable cast preset is currently saved (drives the preset buttons).
  const [hasPreset, setHasPreset] = useState(false);
  const [presetStatus, setPresetStatus] = useState<"saved" | "loaded" | null>(null);
  const [charName, setCharName] = useState("");
  // Nano Flow: the user ticks this instead of uploading a photo in-app. The
  // real photo is attached later in the extension; here it only tells the
  // prompt to keep this person's identity image-only (no invented face).
  const [charHasRealPhoto, setCharHasRealPhoto] = useState(false);
  const [charRole, setCharRole] = useState("");
  const [charIsChild, setCharIsChild] = useState(false);
  const [charHeightCm, setCharHeightCm] = useState("");
  const [charBodyType, setCharBodyType] = useState<CharacterEntry["bodyType"]>("standard");
  const [charOutfit, setCharOutfit] = useState<OutfitDraft | undefined>(undefined);
  const [charMakeup, setCharMakeup] = useState<MakeupMode>("auto");
  const [charAppearance, setCharAppearance] = useState("");
  const [charApprSel, setCharApprSel] = useState("");
  const [charImages, setCharImages] = useState<UploadedImage[]>([]);

  // Step 3: Products (main) + genre-routed auxiliary references.
  const [products, setProducts] = useState<ProductEntry[]>([]);
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodDescSel, setProdDescSel] = useState("");
  const [prodImages, setProdImages] = useState<UploadedImage[]>([]);
  const [prodLink, setProdLink] = useState("");
  const [prodKind, setProdKind] = useState<PlacementKind>("product");
  const [prodWornBy, setProdWornBy] = useState("");
  const [prodPlacement, setProdPlacement] = useState<PlacementMode>("natural");
  // Legacy shared state: non-cooking = named objects/components; cooking =
  // food ingredients. The render branches and server router keep them apart.
  const [ingredients, setIngredients] = useState<ProductEntry[]>([]);
  const [ingName, setIngName] = useState("");
  const [ingDesc, setIngDesc] = useState("");
  const [ingImages, setIngImages] = useState<UploadedImage[]>([]);

  // Cooking-only intake. The source photos/text are OCR'd once into Recipe IR;
  // only the compact, reviewable IR enters the storyboard compiler.
  const [cookingSourceText, setCookingSourceText] = useState("");
  const [cookingSourceImages, setCookingSourceImages] = useState<UploadedImage[]>([]);
  // Neutral default. Nature ASMR is an explicit choice, never inferred merely
  // because the user once supplied an outdoor creator as style inspiration.
  const [cookingStyle, setCookingStyle] = useState<CookingStyle>("kitchen_asmr");
  const [cookingRecipe, setCookingRecipe] = useState<CookingRecipeIR | null>(null);
  const [cookingAnalyzing, setCookingAnalyzing] = useState(false);
  const [cookingAnalysisError, setCookingAnalysisError] = useState<string | null>(null);
  const cookingHandsOnly =
    genre === "cooking" &&
    ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(cookingStyle);

  // Bối cảnh — Cách 1 per-segment: `backgrounds` giữ MỖI ĐOẠN 1 entry
  // (sceneIndices=[n]) là ảnh bối cảnh của đoạn 10s đó.
  const [backgrounds, setBackgrounds] = useState<BackgroundEntry[]>([]);
  // Location source: "auto" (app tự chọn) | "upload" (nạp ảnh bối cảnh theo từng đoạn).
  const [locationMode, setLocationMode] = useState<"auto" | "upload">("auto");
  // Upsert/clear ảnh bối cảnh cho MỘT đoạn 10s: ảnh tải thẳng vào đoạn → đoạn
  // đó có bối cảnh riêng (tách khỏi phòng đã lưu nếu đang dùng chung).
  const setSegmentLocation = (n: number, imgs: UploadedImage[]) => {
    setBackgrounds((prev) => setSegmentPhotos(prev, n, imgs));
  };
  const segmentLocationImages = (n: number): UploadedImage[] => placeForSegment(backgrounds, n)?.images ?? [];
  // Bối cảnh của đoạn `from` dùng luôn cho MỌI đoạn đang trống (một bộ ảnh, gửi
  // một lần). Đoạn đã có ảnh giữ nguyên.
  const applyLocationToOtherSegments = (from: number) => {
    setBackgrounds((prev) => shareWithEmptySegments(prev, from, segmentCount));
  };
  // 🏠 Bối cảnh đã lưu (preset): thư viện các bộ (Nhà tôi…) gồm nhiều phòng có ảnh,
  // lưu trong trình duyệt và dùng lại cho mọi dự án.
  const [locationLibrary, setLocationLibrary] = useState<LocationLibrary>(emptyLibrary);
  const [locationSeed, setLocationSeed] = useState<{ key: number; images: UploadedImage[] } | null>(null);
  // The latest library, so two quick changes (uploads into two rooms) build on each other.
  const locationLibraryRef = useRef<LocationLibrary>(locationLibrary);
  useEffect(() => {
    loadLocationLibrary()
      .then((lib) => { locationLibraryRef.current = lib; setLocationLibrary(lib); })
      .catch(() => undefined);
  }, []);
  const updateLocationLibrary = (update: (library: LocationLibrary) => LocationLibrary) => {
    const next = update(locationLibraryRef.current);
    locationLibraryRef.current = next;
    setLocationLibrary(next);
    // Rooms already pushed into segments follow their new photos / name.
    setBackgrounds((prev) => syncPresetPlaces(prev, next, roomImages));
    saveLocationLibrary(next).catch(() =>
      alert(lang === "vi" ? "Không lưu được bối cảnh (bộ nhớ trình duyệt có thể đã đầy)." : "Could not save the location (browser storage may be full).")
    );
  };
  const toggleSavedRoom = (roomId: string, n: number) => {
    const found = findRoom(locationLibraryRef.current, roomId);
    if (!found) return;
    setLocationMode("upload");
    setBackgrounds((prev) =>
      toggleRoomOnSegment(prev, n, { id: roomId, name: placeName(found.group, found.room), images: roomImages(found.room) })
    );
  };
  const savedRoomOnSegment = (n: number) => placeForSegment(backgrounds, n)?.presetRoomId;

  // Resolved description text (dropdown selection or custom free-text).
  const effectiveCharAppearance = resolveDesc(charApprSel, charAppearance, CHAR_APPR_PROMPT, FORCE_TEXT.character);
  const effectiveProdDesc = resolveDesc(prodDescSel, prodDesc, PROD_DESC_PROMPT, FORCE_TEXT.product);

  // Hydrate approved images handed off from the Image Studio (/studio).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      const h = await loadHandoff<{
        characterImages?: string[];
        productImages?: string[];
        // Optional seed from the Video Analyzer (/analyze)
        storyIdea?: string;
        productName?: string;
        segmentCount?: number;
        forceDialogue?: boolean;
      }>();
      if (!h || cancelled) return;
      const toUploaded = (b64: string): UploadedImage => ({
        id: Math.random().toString(36).slice(2, 10),
        preview: `data:image/jpeg;base64,${b64}`,
        base64: b64,
        fileName: "studio.jpg",
      });
      // Land the handed-off images directly in the visible uploaders (not a
      // hidden "added character" card) so the user SEES them, the Character
      // Studio can reuse them, and handleGenerate auto-includes them as the
      // locked references for the whole storyboard.
      if (h.characterImages && h.characterImages.length > 0) {
        setCharName("Nhân vật chính");
        setCharImages(h.characterImages.slice(0, 1).map(toUploaded));
      }
      if (h.productImages && h.productImages.length > 0) {
        setProdName("Sản phẩm");
        setProdImages(h.productImages.slice(0, 3).map(toUploaded));
      }
      // Seed from the Video Analyzer: prefill the brief so the user just reviews.
      const fromAnalyze = typeof h.storyIdea === "string" && h.storyIdea.length > 0;
      if (fromAnalyze) {
        setStoryIdea(h.storyIdea!);
        if (h.productName) setProductName(h.productName);
        if (typeof h.segmentCount === "number")
          setSegmentCount(Math.min(10, Math.max(3, h.segmentCount)));
        if (typeof h.forceDialogue === "boolean") setForceVietnameseDialogue(h.forceDialogue);
      }
      setFromStudio(true);
      setStep(fromAnalyze ? 0 : 1);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Step 5: Style
  const [style, setStyle] = useState<StoryboardStyle>("cinematic");
  // Character render mode: hard photoreal lock / stylized / auto (see types).
  const [characterRender, setCharacterRender] = useState<"auto" | "photo" | "stylized">("auto");
  const [segmentCount, setSegmentCount] = useState(4);
  // PROJECT-WIDE frame mode (control at the top). Default "single" = ONE clean
  // keyframe per shot, two-frame OFF (Veo 3 lip-sync/motion is best from a single
  // start frame). "auto" = genre policy; "double" = two frames everywhere. A
  // per-shot override below still wins.
  const [frameModeDefault, setFrameModeDefault] = useState<"single" | "auto" | "double">("single");
  // Per-shot manual frame-mode override, keyed by segment_number. Empty ⇒ every
  // shot follows the project-wide frame mode above.
  const [frameModeOverrides, setFrameModeOverrides] = useState<Record<number, FrameModeOverride>>({});
  // Per-shot cross-shot chain override ("auto" = continuity policy, "on"/"off"
  // force it). Empty ⇒ chaining follows the automatic continuity policy.
  const [chainModeOverrides, setChainModeOverrides] = useState<Record<number, "auto" | "on" | "off">>({});
  const [forceVietnameseDialogue, setForceVietnameseDialogue] = useState(true);
  const [videoGoal, setVideoGoal] = useState<VideoGoal>("product_ad");
  // Ordered creative route. Legacy videoGoal/style remain for compatibility,
  // but these independent axes stop topic, objective and rendering from leaking
  // into one another.
  const [audienceGoal, setAudienceGoal] = useState<AudienceGoal>("action");
  const [storyFormat, setStoryFormat] = useState<StoryFormat>("auto");
  const [visualInterpretation, setVisualInterpretation] = useState<VisualInterpretation>("auto");
  const [characterRepresentation, setCharacterRepresentation] = useState<CharacterRepresentation>("auto");
  const [directingProfile, setDirectingProfile] = useState<DirectingProfileId>("auto");
  const [directingProfiles, setDirectingProfiles] = useState<DirectingProfileId[]>([]);
  // Colour grade / film look for the whole video (separate axis from medium + camera).
  const [colorLook, setColorLook] = useState<ColorLookId>("auto");
  const [colorLookCustom, setColorLookCustom] = useState("");
  // Colour look options for the current genre (default + genre-appropriate looks).
  // Declared AFTER the colorLook state so the .find below never reads it in TDZ.
  const allowedColorLooks = new Set(colorLooksForGenre(genre as Genre));
  const colorLookSelectOptions = COLOR_LOOK_OPTIONS
    .filter((option) => allowedColorLooks.has(option.value))
    .map((option) => ({ value: option.value, label: lang === "vi" ? option.label_vi : option.label_en }));
  const selectedColorLook = COLOR_LOOK_OPTIONS.find((option) => option.value === colorLook);
  const selectedColorLookDesc = selectedColorLook
    ? (lang === "vi" ? selectedColorLook.desc_vi : selectedColorLook.desc_en)
    : "";
  // Fixed to "standard": the quality picker UI was removed (text-only Nano Flow
  // — the extension generates images for free), but the input contract keeps it.
  const [imageQuality] = useState<ImageQuality>("standard");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [thumbnailAspectRatio, setThumbnailAspectRatio] = useState<"16:9" | "9:16">("16:9");
  // Keep the thumbnail ratio in step with the VIDEO ratio by default so the two
  // are never mismatched (the source of the 9:16 vs 16:9 confusion); the user can
  // still override the thumbnail ratio in its own selector afterwards.
  useEffect(() => {
    setThumbnailAspectRatio(aspectRatio === "9:16" ? "9:16" : "16:9");
  }, [aspectRatio]);
  // Expression heads in each board's character-reference strip (0 = let Veo act
  // the emotion from the prompt; 2-3 = include a small fixed set).
  const [copiedSeg, setCopiedSeg] = useState<number | null>(null);
  const [zipping, setZipping] = useState(false);
  const [nanoPushed, setNanoPushed] = useState(false);

  const hasCharacterUploads =
    charImages.length > 0 ||
    charHasRealPhoto ||
    characters.some((character) => character.images.length > 0 || character.hasRealPhoto);
  const explicitStylizedRepresentation = isStylizedCharacterRepresentation(
    characterRepresentation
  );
  // A stylised character look and real identity photos cannot both apply
  // (server input gate INPUT-008): the photos lock an exact real face, the
  // style asks for an invented drawn/3D character. Let the user pick one.
  const representationConflict = explicitStylizedRepresentation && hasCharacterUploads;
  const resolveConflictWithPhotos = () => {
    setCharacterRepresentation("uploaded_photoreal");
    if (["anime", "comic", "watercolor", "pencil_sketch", "3d_render", "pixel_art"].includes(style)) setStyle("cinematic");
    setError(null);
  };
  const resolveConflictWithStyle = () => {
    setCharacters((prev) => prev.map((c) => ({ ...c, images: [], hasRealPhoto: false })));
    setCharImages([]);
    setCharHasRealPhoto(false);
    setError(null);
  };
  const effectiveCharacterRepresentation: CharacterRepresentation =
    explicitStylizedRepresentation
      ? characterRepresentation
      : hasCharacterUploads
        ? "uploaded_photoreal"
        : characterRepresentation;
  const previewCharacterRepresentation = resolveCreativeRoute({
    story_idea: storyIdea,
    genre: genre as StoryboardGenerationInput["genre"],
    style,
    scene_count: segmentCount,
    character_representation: effectiveCharacterRepresentation,
  }).effective_character_representation;

  // ─── Helpers ─────────────────────────────────────────────────────

  const addCharacter = () => {
    if (!charName.trim()) return;
    setCharacters((prev) => [
      ...prev,
      {
        name: charName,
        role: charRole,
        appearance: effectiveCharAppearance,
        heightCm: charHeightCm,
        bodyType: charBodyType,
        isChild: charIsChild,
        // One frontal identity photo is the complete character reference.
        images: charImages.slice(0, 1),
        hasRealPhoto: charHasRealPhoto,
        ...(outfitHasContent(charOutfit) ? { outfit: charOutfit } : {}),
        makeup: charMakeup,
      },
    ]);
    setCharOutfit(undefined);
    setCharMakeup("auto");
    setCharName("");
    setCharRole("");
    setCharIsChild(false);
    setCharHasRealPhoto(false);
    setCharHeightCm("");
    setCharBodyType("standard");
    setCharAppearance("");
    setCharApprSel("");
    setCharImages([]);
  };

  // ── Cast preset (reuse the same characters across several projects) ──
  useEffect(() => {
    hasCharacterPreset().then(setHasPreset).catch(() => setHasPreset(false));
  }, []);
  const draftCharacterForPreset = (): CharacterEntry | null => {
    if (!charName.trim()) return null;
    return {
      name: charName.trim(),
      role: charRole,
      appearance: effectiveCharAppearance,
      heightCm: charHeightCm,
      bodyType: charBodyType,
      isChild: charIsChild,
      images: charImages.slice(0, 1),
      hasRealPhoto: charHasRealPhoto,
    };
  };
  const saveCastPreset = async () => {
    const draft = draftCharacterForPreset();
    // Outfits are this project's products, not part of the reusable cast.
    const castToSave: CharacterEntry[] = characters.map(({ outfit: _outfit, ...character }) => character);
    if (draft && !castToSave.some((character) =>
      character.name.trim().toLowerCase() === draft.name.trim().toLowerCase()
    )) castToSave.push(draft);
    if (castToSave.length === 0) return;
    try {
      // Persist the compact blob preview plus the durable base64 bytes. Loading
      // rebuilds a fresh data-URL preview; storing that duplicate here would
      // unnecessarily double the preset's browser-storage footprint.
      await saveCharacterPreset(castToSave);
      setHasPreset(true);
      setPresetStatus("saved");
    } catch {
      alert(
        lang === "vi"
          ? "Không lưu được preset (bộ nhớ trình duyệt có thể đã đầy)."
          : "Could not save the preset (browser storage may be full)."
      );
    }
  };
  const loadCastPreset = async () => {
    const preset = await loadCharacterPreset<CharacterEntry[]>();
    if (preset && preset.length > 0) {
      setCharacters(normalizeCharacterPreset(preset));
      // Clear the draft form so generation cannot append a stale duplicate to
      // the freshly loaded cast.
      setCharName("");
      setCharRole("");
      setCharIsChild(false);
      setCharHasRealPhoto(false);
      setCharHeightCm("");
      setCharBodyType("standard");
      setCharAppearance("");
      setCharApprSel("");
      setCharImages([]);
      setPresetStatus("loaded");
    }
  };
  const clearCastPreset = async () => {
    await clearCharacterPreset();
    setHasPreset(false);
    setPresetStatus(null);
  };

  const addProduct = () => {
    if (!prodName.trim()) return;
    setProducts((prev) => [
      ...prev,
      {
        name: prodName,
        description: effectiveProdDesc,
        images: prodImages,
        link: normalizeShopLink(prodLink) || undefined,
        kind: prodKind,
        wornBy: prodKind === "outfit" ? prodWornBy || undefined : undefined,
        placement: prodPlacement,
      },
    ]);
    setProdName("");
    setProdLink("");
    setProdWornBy("");
    setProdDesc("");
    setProdDescSel("");
    setProdImages([]);
    setProductIR(null);
  };

  const addIngredient = () => {
    if (!ingName.trim() || ingImages.length === 0) return;
    setIngredients((prev) => [
      ...prev,
      { name: ingName, description: ingDesc, images: ingImages },
    ]);
    setIngName("");
    setIngDesc("");
    setIngImages([]);
  };

  const runCookingAnalysis = async (): Promise<CookingRecipeIR | null> => {
    // A dish name alone is not a recipe. Preserve the legacy convenience only
    // when the main idea box clearly contains a substantial pasted recipe.
    const sourceText =
      cookingSourceText.trim() || (storyIdea.trim().length >= 80 ? storyIdea.trim() : "");
    if (!sourceText && cookingSourceImages.length === 0) {
      setCookingAnalysisError(
        lang === "vi"
          ? "Hãy dán công thức hoặc tải ảnh trang sách trước."
          : "Paste a recipe or upload cookbook pages first."
      );
      return null;
    }

    setCookingAnalyzing(true);
    setCookingAnalysisError(null);
    try {
      const compressed = await downscaleRefImages([
        {
          name: "Recipe source",
          images: cookingSourceImages.map((image) => image.base64),
        },
      ]);
      const response = await analyzeCookingRecipe({
        text: sourceText,
        images: compressed[0]?.images ?? [],
      });
      if (!response.success) {
        setCookingAnalysisError(response.error);
        return null;
      }
      setCookingRecipe(response.data);
      if (!storyIdea.trim() && response.data.dish_name) setStoryIdea(response.data.dish_name);
      if (!prodName.trim() && response.data.dish_name)
        setProdName(`${response.data.dish_name} — ảnh thành phẩm`);
      return response.data;
    } catch (analysisError) {
      const message =
        analysisError instanceof Error
          ? analysisError.message
          : lang === "vi"
            ? "Không phân tích được công thức."
            : "Could not analyze the recipe.";
      setCookingAnalysisError(message);
      return null;
    } finally {
      setCookingAnalyzing(false);
    }
  };

  // Fashion: read which garments a character's outfit photos show.
  const analyzeOutfit = async (draft: OutfitDraft) => {
    const compressed = await downscaleRefImages([{ name: draft.name || "outfit", images: draft.images.slice(0, 4).map((image) => image.base64) }]);
    return analyzeOutfitImages({ images: compressed[0]?.images ?? [], name: draft.name, group: draft.group });
  };
  const updateCharacter = (index: number, patch: Partial<CharacterEntry>) =>
    setCharacters((prev) => prev.map((c, j) => (j === index ? { ...c, ...patch } : c)));
  /** "Số nhân vật": add named cards up to n, or drop the last ones (after asking). */
  const setCastCount = (n: number) => {
    if (characters.length > n &&
      !window.confirm(lang === "vi" ? `Bỏ ${characters.length - n} nhân vật cuối trong danh sách?` : `Remove the last ${characters.length - n} character(s)?`)) return;
    setCharacters((prev) => {
      if (prev.length >= n) return prev.slice(0, n);
      const used = new Set(prev.map((c) => c.name.trim().toLowerCase()));
      const next = [...prev];
      for (let k = 1; next.length < n; k++) {
        const name = lang === "vi" ? `Nhân vật ${k}` : `Character ${k}`;
        if (used.has(name.toLowerCase())) continue;
        used.add(name.toLowerCase());
        next.push({ name, role: "", appearance: "", bodyType: "standard", images: [] });
      }
      return next;
    });
  };

  const runProductAnalysis = async (): Promise<ProductIR | null> => {
    const candidate = products[0] ?? (prodImages.length > 0
      ? { name: prodName.trim() || productName.trim() || "Product", description: effectiveProdDesc, images: prodImages }
      : null);
    if (!candidate || candidate.images.length === 0) {
      setProductAnalysisError(lang === "vi" ? "Hãy tải ít nhất một ảnh sản phẩm rõ." : "Upload at least one clear product image.");
      return null;
    }
    setProductAnalyzing(true);
    setProductAnalysisError(null);
    try {
      const compressed = await downscaleRefImages([{
        name: candidate.name,
        description: candidate.description,
        images: candidate.images.slice(0, 4).map((image) => image.base64),
      }]);
      const response = await analyzeAffiliateProduct({
        product_name: productName.trim() || candidate.name,
        user_description: candidate.description,
        verified_uses: affiliateVerifiedUses,
        verified_claims: affiliateVerifiedClaims,
        images: compressed[0]?.images ?? [],
      });
      if (!response.success) {
        setProductAnalysisError(response.error);
        return null;
      }
      setProductIR(response.data);
      if (!productName.trim()) setProductName(response.data.product_name);
      return response.data;
    } catch (analysisError) {
      const message = analysisError instanceof Error ? analysisError.message : "Could not analyze product";
      setProductAnalysisError(message);
      return null;
    } finally {
      setProductAnalyzing(false);
    }
  };

  // ─── Generate ────────────────────────────────────────────────────

  const handleGenerate = async () => {
    if (representationConflict) {
      setError(lang === "vi"
        ? "Nhân vật đang chọn kiểu cách điệu (3D / hoạt hình) nhưng lại có ảnh người thật — hãy chọn một trong hai cách ở khung vàng phía trên."
        : "A stylized character look is selected but real character photos are attached — pick one option in the yellow box above.");
      return;
    }
    if (isAffiliateMode && productIR?.review_status !== "approved") {
      setError(lang === "vi"
        ? "Hãy phân tích ảnh sản phẩm, kiểm tra công dụng/claim rồi tích xác nhận Product IR trước khi dựng."
        : "Analyze the product images, review uses/claims and approve Product IR before generation.");
      setStep(2);
      return;
    }
    setPhase("generating");
    setError(null);
    setExportAttempted(false);
    setProgressPercent(5);
    setProgressMessage(L("preparing"));

    // Cooking has a mandatory compile boundary: raw chat/OCR sources are parsed
    // once, reviewed as Recipe IR, then only that IR proceeds. Other genres
    // never receive any cooking fields, even if stale UI state still exists.
    let recipeForInput = cookingRecipe;
    if (genre === "cooking" && !recipeForInput) {
      setProgressMessage(lang === "vi" ? "Đang đọc công thức và định lượng..." : "Reading recipe quantities...");
      recipeForInput = await runCookingAnalysis();
      if (!recipeForInput) {
        setPhase("input");
        setStep(2);
        return;
      }
    }

    // Auto-include uploads still sitting in the form (user may not have
    // clicked "Add ...") so reference photos are never silently dropped.
    // Hands-only cooking styles KEEP uploaded characters: the compiler scopes
    // them to the final clip only (the eating payoff, face visible).
    const effectiveCharacters = [
          ...characters,
          ...(charImages.length > 0 || (charName.trim() && (charHasRealPhoto || outfitHasContent(charOutfit)))
            ? [{
                name: charName.trim() || "Main character",
                role: charRole,
                appearance: effectiveCharAppearance,
                heightCm: charHeightCm,
                bodyType: charBodyType,
                isChild: charIsChild,
                images: charImages,
                hasRealPhoto: charHasRealPhoto,
                ...(outfitHasContent(charOutfit) ? { outfit: charOutfit } : {}),
                makeup: charMakeup,
              }]
            : []),
        ];
    // Clothes attached to a character become that character's outfit product.
    const takenProductNames = new Set(products.map((p) => p.name.trim().toLowerCase()));
    const outfitProducts: ProductEntry[] = effectiveCharacters.flatMap((c) =>
      outfitHasContent(c.outfit) ? [outfitProductEntry(c.name.trim(), c.outfit, takenProductNames)] : []
    );
    const effectiveProducts: ProductEntry[] = [
      ...products,
      ...outfitProducts,
      // A filled-in but not yet "added" item still counts (photos or a link).
      ...(prodImages.length > 0 || (prodName.trim() && normalizeShopLink(prodLink))
        ? [{
            name: prodName.trim() || "Product",
            description: effectiveProdDesc,
            images: prodImages,
            link: normalizeShopLink(prodLink) || undefined,
            kind: prodKind,
            wornBy: prodKind === "outfit" ? prodWornBy || undefined : undefined,
            placement: prodPlacement,
          }]
        : []),
    ];
    // Placement items are only meaningful outside Cooking (where the "product" is the dish).
    const productPlacementsForInput: ProductPlacement[] = genre === "cooking"
      ? []
      : placementItems(effectiveProducts.map((p) => ({
          name: p.name,
          description: p.description,
          link: p.link,
          kind: p.kind ?? "product",
          worn_by: p.wornBy,
          placement: p.placement ?? "natural",
          has_images: p.images.length > 0,
          ...(p.fashion ? { fashion: p.fashion } : {}),
        })));
    // Per-segment location sets are stored directly in `backgrounds` now.
    const effectiveBackgrounds: BackgroundEntry[] = backgrounds;

    // Include both in-app uploads (legacy) AND Nano Flow "has real photo"
    // declarations. A declared reference has no bytes here — the extension
    // attaches the photo — but it must still be marked isReference so the
    // prompt keeps that person's identity image-only.
    const rawCharacterImages: ImageReference[] = effectiveCharacters
      .filter((c) => c.images.length > 0 || c.hasRealPhoto)
      .map((c) => ({
        name: c.name,
        images: c.images.slice(0, 1).map((i) => i.base64),
        isReference: c.hasRealPhoto || c.images.length > 0,
      }));

    const rawProductImages: ImageReference[] = effectiveProducts
      .filter((p) => p.images.length > 0)
      .map((p) => ({
        name:
          genre === "cooking" && recipeForInput?.dish_name
            ? `${recipeForInput.dish_name} — ảnh thành phẩm`
            : p.name,
        description: p.description,
        images: p.images.map((i) => i.base64),
      }));

    const rawBackgroundImages: ImageReference[] = effectiveBackgrounds
      .filter((b) => b.images.length > 0)
      .map((b) => ({ name: b.name, description: b.description, images: b.images.map((i) => i.base64) }));

    const effectiveIngredients = [
      ...ingredients,
      ...(ingImages.length > 0 && (ingName.trim() || genre === "cooking")
        ? [{
            name: ingName.trim() || `Bộ nguyên liệu ${recipeForInput?.dish_name || "món ăn"}`,
            description:
              ingDesc ||
              (genre === "cooking"
                ? "Ảnh tham chiếu hình dáng và trạng thái thật của các nguyên liệu trong Recipe IR."
                : ""),
            images: ingImages,
          }]
        : []),
    ];
    const rawIngredientImages: ImageReference[] = effectiveIngredients
      .filter((g) => g.images.length > 0)
      .map((g) => ({ name: g.name, description: g.description, images: g.images.map((i) => i.base64) }));

    // Downscale ALL references (incl. full-size studio-generated portraits) to
    // ~1024px BEFORE measuring/sending, so 3+ images comfortably fit under
    // Vercel's 4.5 MB body cap instead of overflowing or being dropped.
    if (rawCharacterImages.length + rawProductImages.length + rawBackgroundImages.length + rawIngredientImages.length > 0) {
      setProgressPercent(8);
      setProgressMessage(L("analyzingImages"));
    }
    const [characterImages, productImages, backgroundImages, ingredientImages] = await Promise.all([
      downscaleRefImages(rawCharacterImages),
      downscaleRefImages(rawProductImages),
      downscaleRefImages(rawBackgroundImages),
      downscaleRefImages(rawIngredientImages),
    ]);

    // FINAL SAFETY NET. Images are already downscaled above, so all the usual
    // references (3+ uploads or studio portraits) now fit easily. This budget
    // only ever trips on a pathological case (e.g. a downscale that failed and
    // fell back to a huge original): keep the FIRST character image (primary
    // face lock) and add more only while under budget, dropping the rest, so
    // the request can never exceed Vercel's ~4.5 MB body cap (which would
    // surface as the opaque "Server Components render" error).
    // NOTE: budget by the base64 STRING length — that is what actually travels
    // over the wire (one base64 char ≈ one transmitted byte).
    const PAYLOAD_BUDGET = 3_900_000; // base64 chars sent; leaves headroom under ~4.5 MB for the rest of the JSON
    const b64Bytes = (s: string) => s.length;
    let payloadUsed = 0;
    let droppedImages = 0;
    const fitRefs = (refs: ImageReference[], alwaysKeepFirst: boolean): ImageReference[] => {
      const out: ImageReference[] = [];
      let isFirst = alwaysKeepFirst;
      for (const ref of refs) {
        const keep: string[] = [];
        for (const b64 of ref.images) {
          const bytes = b64Bytes(b64);
          if (isFirst || payloadUsed + bytes <= PAYLOAD_BUDGET) {
            payloadUsed += bytes;
            keep.push(b64);
          } else {
            droppedImages++;
          }
          isFirst = false;
        }
        if (keep.length > 0) out.push({ ...ref, images: keep });
      }
      return out;
    };
    // CAST-SYNC: guarantee at least ONE photo PER CHARACTER (the identity lock
    // of every cast member) BEFORE spending budget on extra angles — otherwise
    // a heavy first character could silently evict the 2nd/3rd character's
    // photos and break their face lock.
    const fitCharacterRefs = (refs: ImageReference[]): ImageReference[] => {
      const out: ImageReference[] = refs.map((r) => ({ ...r, images: [] as string[] }));
      // Pass 1 — the first photo of EVERY character is always kept.
      refs.forEach((ref, i) => {
        const first = ref.images[0];
        if (first) {
          payloadUsed += b64Bytes(first);
          out[i]!.images.push(first);
        }
      });
      // Pass 2 — keep only the second identity angle per character.
      refs.forEach((ref, i) => {
        for (const b64 of ref.images.slice(1, 2)) {
          const bytes = b64Bytes(b64);
          if (payloadUsed + bytes <= PAYLOAD_BUDGET) {
            payloadUsed += bytes;
            out[i]!.images.push(b64);
          } else {
            droppedImages++;
          }
        }
      });
      return out.filter((r) => r.images.length > 0);
    };
    // Affiliate reference authority: preserve at least the canonical product
    // image before optional extra character/location angles. Other modes keep
    // the established character-first budget policy unchanged.
    const affiliateProductImages = isAffiliateMode || peopleFreeShoot ? fitRefs(productImages, true) : [];
    const cappedCharacterImages = fitCharacterRefs(characterImages);
    // Nano Flow "has real photo" characters carry NO bytes in-app (the photo is
    // attached later in the extension), so the downscale/fit passes above drop
    // them. Re-add them as declared references so the server keeps their
    // identity image-only and the manifest reserves a required reference slot.
    const referenceOnlyChars: ImageReference[] = effectiveCharacters
      .filter((c) => !!c.hasRealPhoto && (c.images?.length ?? 0) === 0)
      .map((c) => ({ name: c.name, images: [], isReference: true }));
    const finalCharacterImages = [...cappedCharacterImages, ...referenceOnlyChars];
    const cappedProductImages = isAffiliateMode || peopleFreeShoot
      ? affiliateProductImages
      : fitRefs(productImages, false);
    const cappedBackgroundImages = fitRefs(backgroundImages, false);
    const cappedIngredientImages = fitRefs(ingredientImages, false);
    // Cách 1 — per-shot location sets (upload mode): pair each capped background
    // image group with its shot assignment so the script stages each 10s shot in
    // its real place. In "auto" mode this stays empty (app invents locations).
    const locationSetsForInput =
      locationMode === "upload"
        ? cappedBackgroundImages.map((bg) => ({
            name: bg.name,
            images: bg.images,
            scene_indices:
              effectiveBackgrounds.find(
                (b) => b.name === bg.name && (b.images?.length ?? 0) > 0
              )?.sceneIndices ?? [],
          }))
        : [];
    const payloadWarnings: string[] =
      droppedImages > 0
        ? [
            lang === "vi"
              ? `Đã bỏ bớt ${droppedImages} ảnh tham chiếu để tránh vượt giới hạn dung lượng máy chủ (giữ lại ảnh quan trọng nhất).`
              : `Dropped ${droppedImages} reference image(s) to stay under the server size limit (kept the most important ones).`,
          ]
        : [];

    const hasUploads =
      cappedCharacterImages.length > 0 ||
      cappedProductImages.length > 0 ||
      cappedIngredientImages.length > 0 ||
      cappedBackgroundImages.length > 0;

    if (hasUploads) {
      setProgressPercent(10);
      setProgressMessage(L("analyzingImages"));
    }

    const input: StoryboardGenerationInput = {
      story_idea: storyIdea.trim() || recipeForInput?.dish_name || "",
      genre: genre as StoryboardGenerationInput["genre"],
      style,
      scene_count: isAffiliateMode ? (affiliateDuration === 30 ? 3 : 2) : segmentCount,
      segment_count: isAffiliateMode ? (affiliateDuration === 30 ? 3 : 2) : segmentCount,
      // beats_per_segment intentionally omitted — the app auto-splits each clip
      // into 3-5 shots from the action (no fixed user-chosen count).
      video_goal: genre === "cooking" ? "cooking" : videoGoal,
      audience_goal: audienceGoal,
      story_format: storyFormat,
      visual_interpretation: visualInterpretation,
      character_representation:
        isStylizedCharacterRepresentation(characterRepresentation)
          ? characterRepresentation
          : finalCharacterImages.length > 0
            ? "uploaded_photoreal"
            : characterRepresentation,
      directing_profile: directingProfiles[0] ?? directingProfile,
      directing_profiles: directingProfiles.length > 0 ? directingProfiles : undefined,
      color_look: colorLook !== "auto" ? colorLook : undefined,
      color_look_custom: colorLook === "custom" ? colorLookCustom.trim() || undefined : undefined,
      script_provider: scriptProvider,
      script_treatment: scriptTreatment,
      // Keep the legacy combined flag only for the exact old configuration.
      anonymous_narration:
        voiceOverEnabled && !characterDialogueEnabled && anonymousNarration,
      voice_over_enabled: voiceOverEnabled,
      character_dialogue_enabled: characterDialogueEnabled,
      anonymous_characters: anonymousNarration,
      narrator_voice_style: voiceOverEnabled
        ? effectiveNarratorVoice || undefined
        : undefined,
      narrator_voice_style_id: voiceOverEnabled
        ? narratorVoiceSel === CUSTOM ? "custom" : narratorVoiceSel
        : undefined,
      character_dialogue_style: characterDialogueEnabled
        ? effectiveTone || undefined
        : undefined,
      dialogue_style_id: characterDialogueEnabled
        ? TONE_PROFILE_ALIAS[toneSel] ?? "auto"
        : undefined,
      content_subtype: isAdGenre ? contentSubtype || undefined : undefined,
      product_ir: isAffiliateMode ? productIR ?? undefined : undefined,
      affiliate_video_style: isAffiliateMode ? affiliateVideoStyle : undefined,
      affiliate_duration_seconds: isAffiliateMode ? affiliateDuration : undefined,
      affiliate_disclosure: isAffiliateMode ? affiliateDisclosure.trim() || undefined : undefined,
      camera_profile_custom: cameraProfileCustom.trim() || undefined,
      product_placements: productPlacementsForInput.length > 0 ? productPlacementsForInput : undefined,
      cute_kids: cuteKids ?? undefined,
      family_drama: familyDrama ?? undefined,
      office_drama: officeDrama ?? undefined,
      quote_story: quoteStory ?? undefined,
      product_story: productStory && isAdGenre ? productStory : undefined,
      product_shoot: productShootActive
        ? {
            presence: productPresence,
            style: productShotStyle,
            category: productCategory,
            ...(productStyleNotes.trim() ? { style_notes: productStyleNotes.trim() } : {}),
          }
        : undefined,
      voice_performance: voiceOverEnabled
        ? {
            role: voiceRole as NonNullable<StoryboardGenerationInput["voice_performance"]>["role"],
            relative_pitch: voicePitch as NonNullable<StoryboardGenerationInput["voice_performance"]>["relative_pitch"],
            pace: voicePace as NonNullable<StoryboardGenerationInput["voice_performance"]>["pace"],
            target_wpm: voiceWpm ? Number.parseInt(voiceWpm, 10) : undefined,
            energy: voiceEnergy as NonNullable<StoryboardGenerationInput["voice_performance"]>["energy"],
            variation: voiceVariation as NonNullable<StoryboardGenerationInput["voice_performance"]>["variation"],
            articulation: voiceArticulation as NonNullable<StoryboardGenerationInput["voice_performance"]>["articulation"],
            pause_style: voicePauseStyle as NonNullable<StoryboardGenerationInput["voice_performance"]>["pause_style"],
            emphasis: voiceEmphasis as NonNullable<StoryboardGenerationInput["voice_performance"]>["emphasis"],
            pronunciation_guide: pronunciationGuide.trim() || undefined,
          }
        : undefined,
      music_enabled: musicEnabled,
      ambience_enabled: ambienceEnabled,
      foley_enabled: foleyEnabled,
      numerology_style: numerologyStyle,
      numerology_hook_mode: numerologyHookMode,
      // Production/camera/action prose stays English. Spoken and audience-facing
      // language is controlled separately by dialogue_language.
      production_prompt_language: "English",
      dialogue_language:
        genre === "cooking" && ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(cookingStyle)
          ? undefined
          : voiceOverEnabled || characterDialogueEnabled
            ? lang === "vi" ? "Vietnamese" : "English"
            : undefined,
      force_dialogue:
        genre === "cooking" && ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(cookingStyle)
          ? false
          : characterDialogueEnabled
            ? forceVietnameseDialogue
            : false,
      cooking_recipe: genre === "cooking" ? recipeForInput ?? undefined : undefined,
      cooking_style: genre === "cooking" ? cookingStyle : undefined,
      character_descriptions: effectiveCharacters.length > 0
        ? effectiveCharacters.map((c) => {
            // A declared "has real photo" character (Nano Flow) is image-only
            // too — the photo is attached in the extension — so it must NOT
            // carry appearance/height/body prose that would fight those pixels.
            const hasCharacterReference = (c.images?.length ?? 0) > 0 || !!c.hasRealPhoto;
            const parsedHeight = Number.parseInt(c.heightCm ?? "", 10);
            const physicalLock = [
              Number.isFinite(parsedHeight) ? `height approximately ${parsedHeight} cm` : "",
              BODY_TYPE_TEXT[c.bodyType],
            ].filter(Boolean).join(", ");
            return {
              name: c.name,
              // A reference photo is the entire appearance contract. Do not
              // pass appearance/height/body prose that can fight the pixels.
              appearance: hasCharacterReference
                ? ""
                : [outfitHasContent(c.outfit) ? GROUP_PERSON[c.outfit.group] : "", c.appearance, physicalLock].filter(Boolean).join(". "),
              personality: "",
              role: c.role,
              is_child: c.isChild || (outfitHasContent(c.outfit) && isChildGroup(c.outfit.group)),
              height_cm:
                !hasCharacterReference && Number.isFinite(parsedHeight)
                  ? parsedHeight
                  : undefined,
              body_type: hasCharacterReference ? undefined : c.bodyType,
              // Children never carry a makeup choice (cosmetics next to a child get prompts refused).
              ...(c.makeup && c.makeup !== "auto" && !c.isChild ? { makeup: c.makeup } : {}),
            };
          })
        : undefined,
      character_images: finalCharacterImages.length > 0 ? finalCharacterImages : undefined,
      product_images: cappedProductImages.length > 0 ? cappedProductImages : undefined,
      ingredient_images: cappedIngredientImages.length > 0 ? cappedIngredientImages : undefined,
      // Upload mode → per-shot location_sets drive the setting; skip the global
      // background lock so it doesn't force ONE place on the whole video.
      background_images:
        locationMode === "upload"
          ? undefined
          : cappedBackgroundImages.length > 0
            ? cappedBackgroundImages
            : undefined,
      location_mode: locationMode,
      location_sets: locationSetsForInput.length > 0 ? locationSetsForInput : undefined,
      setting: effectiveSetting || undefined,
      tone: characterDialogueEnabled ? effectiveTone || undefined : undefined,
      // Ad genres send the product brief; narrative genres send the story brief.
      product_name: isAdGenre ? productName || undefined : undefined,
      selling_points: isAdGenre ? sellingPoints || undefined : undefined,
      call_to_action: isAdGenre ? callToAction || undefined : undefined,
      main_character: !isAdGenre ? mainCharacter || undefined : undefined,
      central_conflict: !isAdGenre ? centralConflict || undefined : undefined,
      target_audience: targetAudience || undefined,
      key_message: keyMessage || undefined,
      image_quality: imageQuality,
      aspect_ratio: aspectRatio,
      thumbnail_aspect_ratio: thumbnailAspectRatio,
      reference_expressions: 0,
      character_render:
        isStylizedCharacterRepresentation(characterRepresentation)
          ? "stylized"
          : finalCharacterImages.length > 0 || characterRepresentation === "generated_human"
          ? "photo"
          : characterRepresentation !== "auto" && characterRepresentation !== "none"
            ? "stylized"
            : characterRender,
    };

    const planFingerprint = fingerprintStoryboardPlan(input, provider);
    const cachedPlan = planCacheRef.current.get(planFingerprint);
    if (cachedPlan) {
      // Always clone before putting cached data back into editable React state.
      // The script editor must never mutate the cached baseline.
      const restored = structuredClone(cachedPlan);
      setGenInput(input);
      setGenAnalysis(restored.analysis);
      setDraft(restored.breakdown);
      setPlanWarnings([
        ...payloadWarnings,
        ...(restored.warnings ?? []),
        lang === "vi"
          ? "Đã dùng lại kế hoạch cùng đầu vào trong phiên này — không gọi lại API."
          : "Reused the identical plan from this browser session — no API call was made.",
      ]);
      setError(null);
      setPhase("script");
      return;
    }

    setProgressPercent(6);
    setProgressMessage(L("creatingScenes"));

    try {
      // The plan runs as two requests, each with its own server time budget:
      // A = image analysis + script + locked context, B = storyboard JSON.
      let prep = planPrepCacheRef.current.get(planFingerprint);
      if (!prep) {
        const prepared = await prepareStoryboardPlan(input, provider);
        if (!prepared.success) {
          setError(prepared.error);
          setPhase("input");
          return;
        }
        prep = prepared.data;
        planPrepCacheRef.current.set(planFingerprint, structuredClone(prep));
      }
      setProgressPercent(45);
      setProgressMessage(
        lang === "vi"
          ? "Đã có kịch bản — đang dựng storyboard từng cảnh 10 giây…"
          : "Script ready — building the 10-second storyboard…"
      );
      const plan = await buildStoryboardPlan(input, provider, structuredClone(prep));
      if (!plan.success) {
        // Keep the script/context for a retry only when the storyboard call ran
        // out of time; any other failure starts the next attempt from scratch.
        if (!/quá lâu|không trả lời|time/i.test(plan.error)) planPrepCacheRef.current.delete(planFingerprint);
        setError(plan.error);
        setPhase("input");
        return;
      }

      // Long video (2–3 minutes): the first request wrote the first part; write
      // the rest here, five clips per request, each with its own server budget.
      const planData = await extendLongPlan(input, plan.data);

      planCacheRef.current.set(planFingerprint, structuredClone(planData));

      // Keep inputs + the generated script, then let the user REVIEW & EDIT it
      // before we spend any image generations (catch wrong gender / dialogue /
      // action while it's still cheap text).
      setGenInput(input);
      setGenAnalysis(planData.analysis);
      setDraft(planData.breakdown);
      setPlanWarnings([...payloadWarnings, ...planData.warnings]);
      setPhase("script");
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
      setPhase("input");
    }
  };

  // Long video written in parts: call extendStoryboardPlan until every clip is
  // written (stops after two calls in a row that add nothing).
  async function extendLongPlan<T extends { breakdown: StoryboardGenerationOutput; analysis: Parameters<typeof extendStoryboardPlan>[0]["analysis"]; videoPrompt: string; warnings: string[]; long_video_total?: number }>(
    input: StoryboardGenerationInput,
    data: T
  ): Promise<T> {
    const total = data.long_video_total ?? 0;
    let current = data;
    let stalls = 0;
    while (total && current.breakdown.segments.length < total && stalls < 2) {
      const done = current.breakdown.segments.length;
      setProgressPercent(Math.min(96, 45 + Math.round((done / total) * 50)));
      setProgressMessage(
        lang === "vi"
          ? `Video dài: đã viết ${done}/${total} cảnh — đang viết tiếp cảnh ${done + 1}–${Math.min(total, done + 5)}…`
          : `Long video: ${done}/${total} clips written — writing clips ${done + 1}–${Math.min(total, done + 5)}…`
      );
      const next = await extendStoryboardPlan({ input, breakdown: current.breakdown, analysis: current.analysis, provider, totalSegments: total });
      if (!next.success) {
        stalls++;
        current = { ...current, warnings: [...current.warnings, next.error] };
        continue;
      }
      stalls = next.data.written > 0 ? 0 : stalls + 1;
      current = { ...current, breakdown: next.data.breakdown, videoPrompt: next.data.videoPrompt };
    }
    if (total && current.breakdown.segments.length < total) {
      current = {
        ...current,
        warnings: [
          ...current.warnings,
          `⚠️ Mới viết được ${current.breakdown.segments.length}/${total} cảnh. Bấm "Viết tiếp các cảnh còn lại" ở trang duyệt kịch bản để viết nốt.`,
        ],
      };
    } else if (total) {
      current = { ...current, warnings: [...current.warnings.filter((w) => !/^Video dài \d+ cảnh: đã viết/.test(w)), `Video dài ${total} cảnh: đã viết đủ ${total}/${total} cảnh.`] };
    }
    return current;
  }

  // Script page: finish a long video whose parts stopped early.
  const [extendingDraft, setExtendingDraft] = useState(false);
  const continueLongDraft = async () => {
    if (!draft || !genInput || !genAnalysis || extendingDraft) return;
    const total = genInput.segment_count ?? draft.segments.length;
    setExtendingDraft(true);
    try {
      const extended = await extendLongPlan(genInput, { breakdown: draft, analysis: genAnalysis, videoPrompt: "", warnings: [], long_video_total: total });
      setDraft(extended.breakdown);
      setPlanWarnings((current) => [...current, ...extended.warnings]);
    } finally {
      setExtendingDraft(false);
    }
  };

  // "Bé cưng viral" one-click build: start once the card's form state has been
  // applied. Hooks must stay above the phase early-returns below.
  useEffect(() => {
    if (!autoGenerate) return;
    setAutoGenerate(false);
    void handleGenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoGenerate]);

  // ─── Build the boards from the (edited) script ───────────────────
  const runBoards = async (
    breakdown: StoryboardGenerationOutput,
    videoPrompt: string,
    warnings: string[]
  ) => {
    if (!genInput || !genAnalysis) return;
    const input = genInput;
    const analysis = genAnalysis;
    setPhase("generating");
    setProgressPercent(12);

    // Nano Flow: text-only mode. Skip paid board image generation entirely and
    // hand off to the extension via the exported manifest. Results screen shows
    // the script + prompts + "Xuất cho Extension" card, no board images.
    if (NANO_FLOW_TEXT_ONLY) {
      setBoardErrors({});
      setProgressPercent(100);
      setResult({
        breakdown,
        characterRefSheetUrl: null,
        storyboardPosterUrl: null,
        thumbnailUrl: null,
        videoPrompt,
        warnings,
      });
      setPhase("result");
      return;
    }

    const segCount = breakdown.segments.length;
    // Auto-draw one master sheet for human review and continuity planning.
    // It is never used as an image-to-video start frame; each clip uses its
    // own clean keyframe, available from the result screen.
    const total = 1;
    let done = 0;
    const bump = () => {
      done++;
      setProgressPercent(12 + Math.round((done / total) * 85));
    };
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    const boardWarnings: string[] = [];
    const errs: Record<string, string> = {};

    const genBoard = async (
      args: Parameters<typeof generateBoardImage>[0],
      label: string,
      key: string
    ): Promise<string | null> => {
      let lastErr = "unknown";
      for (let k = 0; k < 3; k++) {
        try {
          const r = await generateBoardImage(args);
          if (r.success) return r.data.url;
          lastErr = r.error;
        } catch (e) {
          lastErr = e instanceof Error ? e.message : "network error";
        }
        if (k < 2) await sleep(4000 * (k + 1));
      }
      boardWarnings.push(`${label}: ${lastErr}`);
      errs[key] = lastErr;
      return null;
    };

    // One master storyboard sheet for the whole video: all panels + the large
    // character-reference column. This remains a review/planning document.
    setProgressMessage(
      lang === "vi"
        ? `Đang vẽ bảng storyboard tổng (${segCount} cảnh trong 1 ảnh)`
        : `Drawing the master storyboard sheet (${segCount} panels in 1 image)`
    );
    const posterUrl = await genBoard(
      { input, breakdown, analysis, kind: "master", provider },
      lang === "vi" ? "Bảng tổng" : "Master board",
      "master"
    );
    bump();

    setBoardErrors(errs);
    setProgressPercent(100);
    setResult({
      breakdown,
      characterRefSheetUrl: null,
      storyboardPosterUrl: posterUrl,
      thumbnailUrl: null,
      videoPrompt,
      warnings: [...warnings, ...boardWarnings],
    });
    setPhase("result");
  };

  // Finalize the edited script (re-sync Veo prompts) then build the boards.
  const buildStoryboardFromScript = async () => {
    if (!genInput || !genAnalysis || !draft) return;
    setError(null);
    setPhase("generating");
    setProgressMessage(lang === "vi" ? "Đang chốt kịch bản..." : "Finalizing script...");
    setProgressPercent(8);
    try {
      const fin = await finalizeScript({
        input: genInput,
        breakdown: draft,
        analysis: genAnalysis,
        provider,
      });
      if (!fin.success) {
        setError(fin.error);
        setPhase("script");
        return;
      }
      // NON-BLOCKING gate (user's explicit request: "ra bản preview + báo scene
      // nào lỗi, đừng chặn"). A remaining Critical/High no longer blocks the build
      // — we flag the affected scenes and STILL dựng storyboard, so the user gets
      // the boards + prompts and re-runs only the flagged scenes (Flow-Veo style).
      const semanticGate = validateStoryboardSemantics(fin.data.breakdown);
      const gateWarnings: string[] = [];
      if (!semanticGate.ok) {
        const bad = [
          ...new Set(
            semanticGate.findings
              .filter((f) => f.severity === "critical" || f.severity === "high")
              .map((f) => f.segment_number)
              .filter((n): n is number => typeof n === "number")
          ),
        ].sort((a, b) => a - b);
        gateWarnings.push(
          lang === "vi"
            ? `${bad.length ? `⚠️ Còn lỗi ở cảnh ${bad.join(", ")}` : "⚠️ Còn vài cảnh cần xem lại"} — vẫn dựng storyboard; xem lại hoặc chạy lại RIÊNG cảnh đó trong trình chỉnh sửa.\n${formatSemanticReport(semanticGate)}`
            : `${bad.length ? `⚠️ Scenes ${bad.join(", ")} still have issues` : "⚠️ Some scenes need review"} — building anyway; review or re-run just those scenes.\n${formatSemanticReport(semanticGate)}`
        );
      }
      setError(null);
      await runBoards(fin.data.breakdown, fin.data.videoPrompt, [...planWarnings, ...gateWarnings]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
      setPhase("script");
    }
  };

  // ─── Script editor helpers (immutable updates on the draft) ──────
  const updateChar = (i: number, field: string, value: string) =>
    setDraft((d) =>
      d
        ? { ...d, character_locks: d.character_locks.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)) }
        : d
    );
  const updateSeg = (i: number, field: string, value: string) =>
    setDraft((d) =>
      d
        ? {
            ...d,
            segments: d.segments.map((s, idx) =>
              idx === i
                ? field === "dialogue"
                  ? { ...s, dialogue: value, dialogue_lines: undefined }
                  : { ...s, [field]: value }
                : s
            ),
          }
        : d
    );

  // TẦNG 9 turn-taking editor: set a segment's dialogue_lines array (and keep
  // the single dialogue/speaker mirror in sync with the first turn).
  const setSegTurns = (
    i: number,
    turns: { speaker: string; text: string; start_s?: number; end_s?: number }[]
  ) =>
    setDraft((d) =>
      d
        ? {
            ...d,
            segments: d.segments.map((s, idx) =>
              idx === i
                ? {
                    ...s,
                    dialogue_lines: turns.length > 0 ? turns : undefined,
                    dialogue: turns[0]?.text ?? (turns.length === 0 ? "" : s.dialogue),
                    speaker: turns[0]?.speaker ?? s.speaker,
                  }
                : s
            ),
          }
        : d
    );

  /** Current turns of a segment for the editor (seed from the single line). */
  const segTurns = (s: StoryboardGenerationOutput["segments"][number]) =>
    s.dialogue_lines && s.dialogue_lines.length > 0
      ? s.dialogue_lines
      : s.dialogue
        ? [{ speaker: (s.speaker ?? "") as string, text: s.dialogue }]
        : [];

  // Per-scene AI rewrite: after the user edits/adds dialogue turns, re-run the
  // AI on JUST this segment so the action, beats and turn timing are re-
  // choreographed around the new lines (the stale-action problem). The edited
  // lines themselves are locked server-side and never rewritten.
  const rewriteScene = async (i: number) => {
    if (!genInput || !draft || rewriteTarget !== null) return;
    setRewriteTarget(i);
    setError(null);
    try {
      const r = await rewriteSegment({
        input: genInput,
        breakdown: draft,
        segmentIndex: i,
        provider,
      });
      if (r.success) {
        setDraft((d) =>
          d
            ? { ...d, segments: d.segments.map((s, idx) => (idx === i ? r.data.segment : s)) }
            : d
        );
        if (r.data.warnings.length > 0) {
          setPlanWarnings((w) => [...w, ...r.data.warnings]);
        }
      } else {
        setError(r.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rewrite failed");
    } finally {
      setRewriteTarget(null);
    }
  };

  // ─── Review & redo: re-render a single board on demand ───────────
  const regenerateBoard = async (
    target: number | "master" | "thumbnail"
  ) => {
    if (!genInput || !genAnalysis || !result || regenTarget !== null) return;
    setRegenTarget(target);
    try {
      // Pin wardrobe on regenerate too: use an existing OTHER board as the
      // look anchor so the redo matches the rest (e.g. fixing the one that
      // drifted into a suit).
      const anchorSeg = result.breakdown.segments.find(
        (s, idx) => idx !== target && !!s.first_frame_url
      );
      const anchorImage = anchorSeg?.first_frame_url
        ? await toAnchorBase64(anchorSeg.first_frame_url)
        : null;
      const r = await generateBoardImage({
        input: genInput,
        breakdown: result.breakdown,
        analysis: genAnalysis,
        kind: target === "master" ? "master" : target === "thumbnail" ? "thumbnail" : "segment",
        segmentIndex: typeof target === "number" ? target : undefined,
        provider,
        anchorImage: anchorImage ?? undefined,
      });
      const key = typeof target === "number" ? `seg-${target}` : target;
      if (r.success) {
        // Clear any previous failure reason for this board.
        setBoardErrors((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        if (target === "master") {
          setResult({ ...result, storyboardPosterUrl: r.data.url });
        } else if (target === "thumbnail") {
          setResult({ ...result, thumbnailUrl: r.data.url });
        } else {
          const segments = result.breakdown.segments.slice();
          const seg = segments[target];
          if (seg) segments[target] = { ...seg, first_frame_url: r.data.url };
          setResult({ ...result, breakdown: { ...result.breakdown, segments } });
        }
      } else {
        setBoardErrors((prev) => ({ ...prev, [key]: r.error }));
        setError(r.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Regenerate failed");
    } finally {
      setRegenTarget(null);
    }
  };

  // ─── Generate a clean keyframe (veoflow first-frame) for one clip ──
  const genKeyframe = async (index: number) => {
    if (!genInput || !genAnalysis || !result || keyframeBusy !== null) return;
    setKeyframeBusy(index);
    try {
      const r = await generateBoardImage({
        input: genInput,
        breakdown: result.breakdown,
        analysis: genAnalysis,
        kind: "keyframe",
        segmentIndex: index,
        provider,
      });
      if (r.success) {
        const segments = result.breakdown.segments.slice();
        const seg = segments[index];
        if (seg) segments[index] = { ...seg, keyframe_url: r.data.url };
        setResult({ ...result, breakdown: { ...result.breakdown, segments } });
      } else {
        setError(r.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Keyframe failed");
    } finally {
      setKeyframeBusy(null);
    }
  };

  // ─── Downloads ───────────────────────────────────────────────────

  const downloadImage = async (url: string, filename: string) => {
    try {
      // Works for both data URIs (Gemini) and remote URLs (DALL-E)
      const res = await fetch(url);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      // Fallback: open in new tab if fetch fails (e.g. CORS)
      window.open(url, "_blank");
    }
  };

  const copyVideoPrompt = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.videoPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copySegmentPrompt = (segNumber: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSeg(segNumber);
    setTimeout(() => setCopiedSeg(null), 2000);
  };

  // ─── Nano Flow: export the manifest for the AutoFlow Reel extension ───────
  const buildResultManifest = () => {
    if (!result) return null;
    // Character reference photos for the manifest come from the FULL-RES cast in
    // client state (UploadedImage.base64), NOT the downscaled/budget-trimmed copy
    // sent to the server — the manifest is exported client-side with no payload
    // cap, so the extension receives the user's real photos and auto-loads them
    // (no manual per-image attach). Falls back to the sent copy if state is empty.
    const clientCharacterRefs: ImageReference[] = characters
      .filter((c) => (c.images?.length ?? 0) > 0)
      .map((c) => ({
        name: c.name.trim(),
        images: c.images.map((img) => img.base64).filter(Boolean),
      }))
      .filter((r) => r.images.length > 0);
    const manifestCharacterRefs = mergeCharacterReferences(
      clientCharacterRefs,
      (genInput?.character_images ?? []).filter((reference) =>
        (reference.images?.length ?? 0) > 0
      ),
    );
    const speechContract = genInput
      ? buildSpeechManifestContract(genInput)
      : undefined;
    // Build the STRUCTURED Veo clips once and embed them in the manifest so each
    // shot's video_prompt is the high-quality structured scene JSON (not a flat
    // paragraph) and the keyframe prompt is composed from that same scene.
    const veoJson = buildVeoJson(result.breakdown, {
      aspectRatio: genInput?.aspect_ratio ?? "9:16",
      dialogueLanguage: genInput?.dialogue_language ?? "Vietnamese",
      narratorVoiceStyle: genInput?.narrator_voice_style,
      musicEnabled: genInput?.music_enabled,
      ambienceEnabled: genInput?.ambience_enabled,
      foleyEnabled: genInput?.foley_enabled,
      ambientAudio: genreAmbientAudio(genInput?.genre, genInput?.video_goal),
      hasLocationRef: (genInput?.background_images?.length ?? 0) > 0,
      characterReferenceNames: (genInput?.character_images ?? [])
        .filter((c) => (c.images?.length ?? 0) > 0 || c.isReference === true)
        .map((c) => c.name),
      characterRepresentation:
        genInput?.character_representation ?? effectiveCharacterRepresentation,
      speechMode: speechContract?.mode,
      anonymousCharacters: speechContract?.anonymous_characters,
    });
    const veoClips = Array.isArray((veoJson as { clips?: unknown[] }).clips)
      ? ((veoJson as { clips: Array<Record<string, unknown>> }).clips)
      : [];
    const manifestCharacterRepresentation =
      genInput?.character_representation ?? effectiveCharacterRepresentation;
    const manifest = buildNanoFlowManifest(result.breakdown, {
      aspectRatio: genInput?.aspect_ratio ?? "9:16",
      thumbnailAspectRatio: genInput?.thumbnail_aspect_ratio ?? thumbnailAspectRatio,
      // Legacy board mode only: honor a stored beats_per_segment if an older
      // project has one; clean keyframe mode ignores it (single frame per shot).
      beatsPerSegment: genInput?.beats_per_segment,
      dialogueLanguage: genInput?.dialogue_language ?? "Vietnamese",
      ...(speechContract ? { speechContract } : {}),
      // Selected video style → lock the manifest (board + video) to that medium.
      characterRepresentation: manifestCharacterRepresentation,
      characterStylePrompt: characterWorldStylePrompt(manifestCharacterRepresentation),
      anonymousNarration:
        genInput?.anonymous_characters ?? genInput?.anonymous_narration === true,
      veoClips,
      productNames: (genInput?.product_images ?? []).map((product) => product.name),
      productReferences:
        genInput?.product_ir?.review_status === "approved" || genInput?.product_shoot?.presence || (genInput?.product_placements?.length ?? 0) > 0
          ? genInput?.product_images
          : undefined,
      productPlacements: genInput?.product_placements,
      ...(genInput?.cute_kids
        ? { cuteKids: { filming: genInput.cute_kids.filming, kidName: genInput.cute_kids.kidName, traits: genInput.cute_kids.traits, kidAge: genInput.cute_kids.kidAge } }
        : {}),
      // Embed each uploaded character frontal photo so the extension auto-loads
      // it (no manual per-image attach). No photo ⇒ a null slot as before.
      characterReferences: manifestCharacterRefs.length > 0 ? manifestCharacterRefs : undefined,
      characterMakeup: Object.fromEntries(
        (genInput?.character_descriptions ?? [])
          .filter((c) => c.makeup && c.makeup !== "auto" && !c.is_child)
          .map((c) => [c.name, c.makeup as MakeupMode])
      ),
      affiliateProductIR: genInput?.product_ir,
      affiliateDisclosure: genInput?.affiliate_disclosure,
      // Frame-mode policy: genre + directing profile pick the default start vs
      // start_end (2-frame) mode per shot; per-shot manual overrides win. §6.2.
      genre: genInput?.genre,
      directingProfile: genInput?.directing_profile,
      // Project-wide default = SINGLE keyframe (two-frame OFF) unless the user
      // switches the top control to "auto"/"double"; per-shot overrides win.
      // While the frame-mode UI is HIDDEN (SHOW_FRAME_MODE_CONTROLS=false) the
      // app is HARD-LOCKED to a single keyframe: ignore any stale state so a
      // two-frame shot can never leak. Flip the flag to restore both.
      frameModeDefault: SHOW_FRAME_MODE_CONTROLS ? frameModeDefault : "single",
      continuityEndFrames,
      frameModeOverrides: SHOW_FRAME_MODE_CONTROLS ? frameModeOverrides : {},
      // Hidden frame controls mean the production path is genuinely single and
      // independent per shot. Do not leak stale local-storage chain overrides.
      chainModeOverrides: SHOW_FRAME_MODE_CONTROLS ? chainModeOverrides : {},
      // Cách 1 — embed uploaded location photos into the downloadable manifest.
      locationSets: genInput?.location_mode === "upload" ? genInput?.location_sets : undefined,
    });
    return manifest;
  };

  // Preview is always available. This memo is the separate export-readiness
  // state used only by manifest download, extension push and ZIP.
  const exportBundle = useMemo((): {
    manifest: ReturnType<typeof buildNanoFlowManifest> | null;
    report: SemanticValidationReport;
    error: string | null;
  } | null => {
    if (!result) return null;
    try {
      const manifest = buildResultManifest();
      if (!manifest) return null;
      return {
        // The gate checks the canonical contract (its blocks must agree word for
        // word); Flow, the extension and the files get the compact projection
        // that writes each of those rules once.
        manifest: compactNanoFlowManifest(manifest),
        report: validateExportReadiness(result.breakdown, manifest),
        error: null,
      };
    } catch (gateError) {
      const message = gateError instanceof Error ? gateError.message : String(gateError);
      return {
        manifest: null,
        report: {
          ok: false,
          findings: [{
            code: "EXPORT-000",
            severity: "critical",
            scope: "project",
            message: "Không thể biên dịch dữ liệu export để kiểm tra.",
            evidence: message,
          }],
          counts: { critical: 1, high: 0, medium: 0, total: 1 },
          summary: "export readiness gate: 1 critical, 0 high, 0 medium",
        },
        error: message,
      };
    }
    // exportCheckVersion intentionally forces a free deterministic re-check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, genInput, characters, frameModeDefault, frameModeOverrides, chainModeOverrides, thumbnailAspectRatio, effectiveCharacterRepresentation, exportCheckVersion, continuityEndFrames]);

  const cleanManifestForExport = () => {
    if (!exportBundle?.manifest) {
      setExportAttempted(true);
      return null;
    }
    // Hard continuity gate: script-supervisor high findings lock the export
    // until they are repaired or the user explicitly exports anyway.
    const continuitySignature = continuityGateSignature(exportBundle.report);
    if (assessContinuityExportGate(exportBundle.report, continuitySignature === continuityOverrideSignature).blocked) {
      setExportAttempted(true);
      return null;
    }
    // Soft export gate: semantic/continuity findings travel with the manifest
    // as QA evidence but never strand a valid JSON/ZIP/Extension payload.
    // A successful warning-bearing export is an allowed amber QA state, not a
    // failed/red attempt. Red is reserved for manifest compilation failure.
    setExportAttempted(false);
    return {
      ...exportBundle.manifest,
      export_qa: {
        status: exportBundle.report.ok ? "clean" as const : "exported_with_warnings" as const,
        counts: exportBundle.report.counts,
        findings: exportBundle.report.findings,
      },
    };
  };

  const repairExportAtSource = async (segmentNumber?: number) => {
    if (!genInput || !genAnalysis || !result || exportRepairTarget !== null) return;
    const beforeReport = exportBundle?.report;
    const before = blockingFindingCount(beforeReport);
    const signature = exportRepairSignature(beforeReport);
    if (signature && attemptedExportRepairSignatures.includes(signature)) {
      setExportRepairProgress({ before, after: before, fixed: 0, percent: 0, status: "no_progress" });
      setResult((current) => current ? {
        ...current,
        warnings: [...new Set([...current.warnings, "Bộ lỗi này đã được AI thử sửa nhưng không thay đổi đủ để chạy lại. App đã dừng gọi AI lặp để tránh tốn token; bạn vẫn có thể xuất file kèm cảnh báo."])],
      } : current);
      return;
    }
    setExportRepairTarget(segmentNumber ?? "all");
    setError(null);
    try {
      const repaired = await repairExportFindings({
        input: genInput,
        breakdown: result.breakdown,
        analysis: genAnalysis,
        provider,
        ...(segmentNumber !== undefined ? { segmentNumber } : {}),
      });
      if (!repaired.success) {
        setError(repaired.error);
        return;
      }
      const after = blockingFindingCount(repaired.data.report);
      const { fixed, percent } = calculateRepairImprovement(before, after);
      const status: ExportRepairProgress["status"] = after === 0
        ? "clean"
        : fixed > 0
          ? "improved"
          : repaired.data.used_ai ? "no_progress" : "deterministic";
      setExportRepairProgress({ before, after, fixed, percent, status });
      if (repaired.data.used_ai && signature) {
        setAttemptedExportRepairSignatures((current) => current.includes(signature) ? current : [...current, signature]);
      }
      const repairedLabel = repaired.data.repaired_segment_numbers.length
        ? repaired.data.repaired_segment_numbers.join(", ")
        : segmentNumber !== undefined ? String(segmentNumber) : "";
      setResult((current) => current ? {
        ...current,
        breakdown: repaired.data.breakdown,
        videoPrompt: repaired.data.videoPrompt,
        warnings: [
          ...current.warnings.filter((warning) =>
            !/^Đã dùng đúng 1 lượt AI để sửa tại chỗ|^Đã dùng đúng 1 batch AI|^Đã sửa deterministic miễn phí|^Đã sửa được \d+\/\d+ lỗi|^AI đã thử 1 batch nhưng|^Bộ sửa deterministic/iu.test(warning)
          ),
          after === 0
            ? `${repaired.data.used_ai ? "Đã dùng đúng 1 batch AI" : "Đã sửa deterministic miễn phí"} và validator xác nhận sạch 100%; ảnh và thumbnail không được tạo lại.`
            : fixed > 0
              ? `Đã sửa được ${fixed}/${before} lỗi đang chặn (${percent}%)${repairedLabel ? ` tại cảnh ${repairedLabel}` : ""}; còn ${after} cảnh báo. Export vẫn mở và không tạo lại ảnh/thumbnail.`
              : `${repaired.data.used_ai ? "AI đã thử 1 batch nhưng" : "Bộ sửa deterministic"} chưa làm giảm finding (${before} → ${after}). App sẽ không gọi lặp cùng bộ lỗi; export vẫn mở kèm cảnh báo.`,
        ],
      } : current);
      setExportAttempted(false);
      setExportCheckVersion((version) => version + 1);
    } catch (repairError) {
      setError(repairError instanceof Error ? repairError.message : "Export repair failed");
    } finally {
      setExportRepairTarget(null);
    }
  };

  // Download the manifest as a .nanoflow.json file the user can drop into the
  // extension's "Nạp manifest" import.
  const downloadNanoManifest = () => {
    const manifest = cleanManifestForExport();
    if (!manifest) return;
    const safeTitle = toAsciiSlug(manifest.project.title).slice(0, 40) || "storyboard";
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeTitle}.nanoflow.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // One-click push: postMessage the manifest to the extension (which listens
  // for NANO_FLOW_MESSAGE_SOURCE/TYPE on window). Falls back to download if the
  // extension isn't listening.
  const pushNanoToExtension = () => {
    const manifest = cleanManifestForExport();
    if (!manifest) return;
    try {
      // Envelope must match NanoFlowPushMessage / the extension's listener
      // (sidepanel.js reads d.payload). See DESIGN.md §7. When Storyboard runs
      // embedded as an iframe inside the extension side panel, the listener
      // lives in the parent frame, so post to window.parent (=== window when
      // standalone, harmless). The download button is the always-works fallback.
      const envelope = {
        source: NANO_FLOW_MESSAGE_SOURCE,
        type: NANO_FLOW_MESSAGE_TYPE,
        payload: manifest,
      };
      window.parent.postMessage(envelope, "*");
      if (window.parent !== window) window.postMessage(envelope, "*");
      setNanoPushed(true);
      setTimeout(() => setNanoPushed(false), 2500);
    } catch {
      downloadNanoManifest();
    }
  };

  // Download all segment frames + prompts as a single ZIP.
  const downloadAllFrames = async () => {
    if (!result) return;
    const cleanManifest = cleanManifestForExport();
    if (!cleanManifest) return;
    setZipping(true);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const safeTitle = toAsciiSlug(result.breakdown.title).slice(0, 40);
      // ZIP and standalone JSON share exactly the same clean manifest gate.
      zip.file(
        `${safeTitle || "storyboard"}.nanoflow.json`,
        JSON.stringify(cleanManifest, null, 2)
      );
      const continuityLog = continuityLogText(cleanManifest);
      if (continuityLog) zip.file("continuity_log.txt", continuityLog);

      // Frames (board) + clean keyframes (Veo first-frame)
      for (const seg of result.breakdown.segments) {
        const num = String(seg.segment_number).padStart(2, "0");
        if (seg.first_frame_url) {
          try {
            const blob = await (await fetch(seg.first_frame_url)).blob();
            zip.file(`board_${num}.png`, blob);
          } catch {}
        }
        if (seg.keyframe_url) {
          try {
            const blob = await (await fetch(seg.keyframe_url)).blob();
            zip.file(`keyframe_${num}.jpg`, blob);
          } catch {}
        }
      }
      // Ref sheet + poster
      if (result.characterRefSheetUrl) {
        try {
          const b = await (await fetch(result.characterRefSheetUrl)).blob();
          zip.file(`character_reference_sheet.png`, b);
        } catch {}
      }
      if (result.storyboardPosterUrl) {
        try {
          const b = await (await fetch(result.storyboardPosterUrl)).blob();
          zip.file(`storyboard_overview.png`, b);
        } catch {}
      }
      const exportedThumbnailAspect = genInput?.thumbnail_aspect_ratio ?? "16:9";
      const thumbnailFileName = `thumbnail_${exportedThumbnailAspect.replace(":", "x")}.png`;
      // Thumbnail (video cover) — included once generated at the selected ratio.
      if (result.thumbnailUrl) {
        try {
          const b = await (await fetch(result.thumbnailUrl)).blob();
          zip.file(thumbnailFileName, b);
        } catch {}
      }
      // Assembly guide / prompts
      zip.file(`video_assembly_guide.txt`, result.videoPrompt);

      // ── Master prompt (line-based, one paste-ready prompt per clip) ──
      const bd = result.breakdown;
      const aspect = genInput?.aspect_ratio ?? "9:16";
      const oneLine = (s: string) => (s ?? "").replace(/\s*\n\s*/g, " ").replace(/\s{2,}/g, " ").trim();
      const kf = (n: number) => `keyframe_${String(n).padStart(2, "0")}.jpg`;

      const masterLines: string[] = [
        `# ${bd.title}`,
        bd.synopsis ? `# ${oneLine(bd.synopsis)}` : "",
        `# ${bd.segments.length} clips · ${aspect} · Omni Flash / Veo (10s per clip)`,
        `# For each clip: attach your CHARACTER PHOTO as the reference, then paste the PROMPT.`,
        "",
      ];
      for (const seg of bd.segments) {
        const legacyPrompt = oneLine(seg.full_prompt ?? seg.motion_prompt ?? "");
        masterLines.push(
          `[SEGMENT ${seg.segment_number} — ${(seg.marketing_role || "").toUpperCase()} — ${seg.duration_seconds ?? 10}s]`,
          `OPTIONAL START FRAME: ${seg.keyframe_url ? kf(seg.segment_number) : "crop the matching scene panel from storyboard_overview.png, or use Text-to-Video/Ingredients"}`,
          `PROMPT: ${legacyPrompt}`,
        );
        const dialogueSupplement = legacyDialogueSupplement(
          legacyPrompt,
          seg.dialogue,
          seg.speaker
        );
        if (dialogueSupplement) masterLines.push(dialogueSupplement);
        masterLines.push("");
      }
      zip.file(`master_prompt.txt`, masterLines.join("\n"));

      // ── Clean prompts-only file — NO headers/labels, one prompt per block,
      // blank line between prompts, ready to paste straight into a video tool. ──
      const promptsOnly = bd.segments
        .map((seg) => oneLine(seg.full_prompt ?? seg.motion_prompt ?? ""))
        .filter(Boolean)
        .join("\n\n");
      zip.file(`prompts.txt`, promptsOnly);

      // ── Structured Flow/Veo JSON — one concise, independent object per clip. ──
      const exportSpeechContract = genInput
        ? buildSpeechManifestContract(genInput)
        : undefined;
      const veoJson = buildVeoJson(bd, {
        aspectRatio: aspect,
        dialogueLanguage: genInput?.dialogue_language ?? "Vietnamese",
        narratorVoiceStyle: genInput?.narrator_voice_style,
        musicEnabled: genInput?.music_enabled,
        ambienceEnabled: genInput?.ambience_enabled,
        foleyEnabled: genInput?.foley_enabled,
        ambientAudio: genreAmbientAudio(genInput?.genre, genInput?.video_goal),
        hasLocationRef: (genInput?.background_images?.length ?? 0) > 0,
        characterReferenceNames: (genInput?.character_images ?? [])
          .filter((c) => (c.images?.length ?? 0) > 0)
          .map((c) => c.name),
        characterRepresentation:
          genInput?.character_representation ?? effectiveCharacterRepresentation,
        speechMode: exportSpeechContract?.mode,
        anonymousCharacters: exportSpeechContract?.anonymous_characters,
      });
      const clipArr = Array.isArray((veoJson as { clips?: unknown[] }).clips)
        ? ((veoJson as { clips: unknown[] }).clips as unknown[]).map((clip) => compactVideoPrompt(clip))
        : [];
      zip.file(
        `veo_prompts.json`,
        JSON.stringify(clipArr.length ? { ...(veoJson as Record<string, unknown>), clips: clipArr } : veoJson, null, 2)
      );
      // Human-readable blocks: one pretty JSON object, blank line, next object.
      zip.file(
        `veo_prompts_blocks.txt`,
        clipArr.map((clip) => JSON.stringify(clip, null, 2)).join("\n\n")
      );
      // JSON Lines: exactly one complete compact prompt per physical line for
      // bulk splitters/automation tools.
      zip.file(
        `veo_prompts.jsonl`,
        clipArr.map((c) => JSON.stringify(c)).join("\n")
      );
      // Also provide one standalone JSON file per scene for direct copy/paste.
      clipArr.forEach((clip, index) => {
        const sceneNumber = String(index + 1).padStart(2, "0");
        zip.file(`veo_json/scene_${sceneNumber}.json`, JSON.stringify(clip, null, 2));
      });

      // ── Ready-to-post social captions (TikTok / YT Shorts / FB Reels) ──
      // Written by the AI together with the script, so each caption references
      // THIS video's actual hook/story — copy-paste when uploading.
      const sp = bd.social_posts;
      if (sp) {
        const tags = (arr?: string[]) => (arr ?? []).join(" ");
        const social = [
          "BÀI ĐĂNG CHO TỪNG NỀN TẢNG (copy nguyên khối khi đăng video)",
          "============================================================",
          "",
          "── 1) TIKTOK ──────────────────────────────────────────────",
          sp.tiktok?.caption ?? "",
          "",
          tags(sp.tiktok?.hashtags),
          "",
          "── 2) YOUTUBE SHORTS ──────────────────────────────────────",
          `TIÊU ĐỀ: ${sp.youtube_shorts?.title ?? ""}`,
          "",
          "MÔ TẢ:",
          sp.youtube_shorts?.description ?? "",
          "",
          tags(sp.youtube_shorts?.hashtags),
          "",
          "── 3) FACEBOOK REELS ──────────────────────────────────────",
          sp.facebook_reel?.caption ?? "",
          "",
          tags(sp.facebook_reel?.hashtags),
          "",
          "MẸO ĐĂNG:",
          "  - TikTok: đăng kèm caption + hashtag ở trên; ghim 1 comment đặt câu hỏi để kéo tương tác.",
          "  - YouTube Shorts: dán TIÊU ĐỀ vào title, MÔ TẢ + hashtag vào description (giữ #Shorts).",
          "  - Facebook Reels: caption dài hơn được — giữ câu hỏi cuối để kéo comment/share.",
          "  - Giờ vàng gợi ý: 11h30-13h & 19h-22h (giờ VN). Trả lời comment trong 30 phút đầu.",
        ].join("\n");
        zip.file(`bai_dang_social.txt`, social);
      }

      // ── Plain how-to-use guide (so the files are self-explanatory) ──
      const readme = [
        "CÁCH DÙNG BỘ PROMPT NÀY VỚI VEO / OMNI FLASH",
        "=============================================",
        "",
        "Mỗi clip làm ĐỘC LẬP nhưng chỉ cần 1 storyboard tổng để duyệt:",
        "  1) Ưu tiên Text-to-Video hoặc Ingredients/References và dán JSON của đúng cảnh.",
        "     Ảnh nhân vật/bối cảnh thêm ở mục Ingredients/References nếu Flow có mục đó.",
        "     Nếu dùng Frames-to-Video, crop miễn phí đúng ô cảnh từ storyboard_overview.png",
        "     rồi dùng ảnh crop làm start frame; KHÔNG dùng cả bảng nhiều ô làm start frame.",
        "  2) Dán ĐÚNG một object cảnh: file veo_json/scene_NN.json, một khối trong",
        "     veo_prompts_blocks.txt, hoặc một dòng tương ứng trong veo_prompts.jsonl.",
        "  3) Đặt tỉ lệ " + aspect + ", tạo clip. Lặp cho " + bd.segments.length + " clip rồi ghép (CapCut/ffmpeg).",
        "",
        "Mỗi object cảnh đã TỰ CHỨA character_lock + background_lock + camera + hành động",
        "+ âm thanh + dialogue. Chỉ dán MỘT object cho mỗi lần tạo video.",
        "Không bắt buộc tạo keyframe AI; keyframe chỉ là lựa chọn thêm khi cần ảnh khởi đầu nét hơn.",
        "",
        "\"continuity\" / \"Nối tiếp\": chỉ là GHI CHÚ cho bạn biết clip này nối với clip trước thế nào",
        "(để ghép mượt) — KHÔNG dán vào Veo. Segment 1 ghi 'opening shot' vì là cảnh mở đầu.",
        "",
        "FILE NÀO DÙNG GÌ:",
        "  - prompts.txt        → GỌN NHẤT: chỉ có các prompt, mỗi prompt cách nhau 1 dòng",
        "      trống, KHÔNG tiêu đề/giới thiệu. Đưa thẳng file này vào tool tạo video, hoặc",
        "      copy từng đoạn (mỗi đoạn = 1 clip) rồi dán vào Veo (đính kèm ảnh nhân vật).",
        "  - veo_prompts.json   → toàn bộ project, mảng \"clips\" chứa các prompt JSON gọn.",
        "  - veo_prompts_blocks.txt → từng object JSON được xuống dòng đẹp, cách nhau 1 dòng",
        "      trống; dùng để đọc và copy thủ công từng cảnh.",
        "  - veo_prompts.jsonl  → mỗi DÒNG VẬT LÝ = 1 prompt JSON hoàn chỉnh; dùng để copy",
        "      hàng loạt hoặc đưa vào công cụ tự chia dòng/batch.",
        "  - veo_json/scene_NN.json → một file JSON độc lập cho từng cảnh, dán nguyên object.",
        "  - master_prompt.txt  → bản prompt văn bản cũ dự phòng khi không dùng JSON.",
        "  - bai_dang_social.txt→ BÀI ĐĂNG viết sẵn cho TikTok / YouTube Shorts / Facebook",
        "      Reels (caption + hashtag SEO, bám đúng nội dung video này) — copy khi đăng.",
        `  - ${thumbnailFileName} → ẢNH BÌA ${exportedThumbnailAspect} (nếu bạn đã bấm 'Tạo thumbnail'),`,
        "      bám đúng hook và phong cách video — kiểm tra chính tả trước khi đăng, lỗi thì Tạo lại.",
        "",
        "MẸO: mỗi clip đều có \"negative_prompt\" liệt kê rõ những thứ phải tránh",
        "(morphing, warping, teleporting, floating/duplicated objects, tay/ngón lỗi,",
        "đổi mặt, chữ/sub trên màn hình, da nhựa CGI…). Giữ nguyên trường này khi dán.",
        "",
      ].join("\n");
      zip.file(`README_HUONG_DAN.txt`, readme);

      const out = await zip.generateAsync({ type: "blob" });
      const objectUrl = URL.createObjectURL(out);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `${safeTitle || "storyboard"}_package.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } finally {
      setZipping(false);
    }
  };

  // ─── Language Toggle Button ──────────────────────────────────────

  const LangToggle = () => (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
      className="gap-1.5 text-xs"
    >
      <Globe className="h-3.5 w-3.5" />
      {L("langLabel")}
    </Button>
  );

  // ─── Generating Phase ──────────────────────────────────────────────

  if (phase === "generating") {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <Loader2 className="mx-auto mb-6 h-12 w-12 animate-spin text-primary" />
        <h2 className="mb-2 text-xl font-bold">{L("generating")}</h2>
        <p className="mb-6 text-sm text-muted-foreground">{progressMessage}</p>
        <Progress value={progressPercent} showLabel className="mx-auto max-w-xs" />
      </div>
    );
  }

  // ─── Script Review / Edit Phase ─────────────────────────────────────
  if (phase === "script" && draft) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {lang === "vi" ? "Duyệt & sửa kịch bản" : "Review & edit the script"}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {lang === "vi"
                ? "Kiểm tra & sửa kịch bản TRƯỚC khi vẽ ảnh (sửa ở đây miễn phí, nhanh). Đặc biệt: kiểm tra giới tính/diện mạo nhân vật và lời thoại. Ưng rồi bấm 'Dựng Storyboard'."
                : "Check & fix the script BEFORE drawing (editing here is free & fast). Especially verify the character's gender/look and the dialogue. Then hit 'Build storyboard'."}
            </p>
          </div>
          <LangToggle />
        </div>

        {error && <div className="whitespace-pre-wrap rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

        {/* Title */}
        <Card>
          <CardContent className="space-y-2 p-4">
            <label className="text-xs font-medium text-muted-foreground">
              {lang === "vi" ? "Tiêu đề" : "Title"}
            </label>
            <Input value={draft.title} onChange={(e) => setDraft((d) => (d ? { ...d, title: e.target.value } : d))} />
            {draft.synopsis && <p className="text-xs text-muted-foreground">{draft.synopsis}</p>}
          </CardContent>
        </Card>

        {/* Characters */}
        {draft.character_locks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" /> {lang === "vi" ? "Nhân vật" : "Characters"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {draft.character_locks.map((c, i) => (
                <div key={i} className="space-y-2 rounded-lg border p-3">
                  <p className="text-sm font-semibold">{c.name}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">
                        {lang === "vi" ? "Giới tính ⚠️" : "Gender ⚠️"}
                      </label>
                      <Select
                        value={c.gender ?? ""}
                        onChange={(e) => updateChar(i, "gender", e.target.value)}
                        options={[
                          { value: "male", label: lang === "vi" ? "Nam" : "Male" },
                          { value: "female", label: lang === "vi" ? "Nữ" : "Female" },
                        ]}
                        placeholder={lang === "vi" ? "Chọn..." : "Pick..."}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">
                        {lang === "vi" ? "Tuổi" : "Age"}
                      </label>
                      <Input value={c.gender_age ?? ""} onChange={(e) => updateChar(i, "gender_age", e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        {lang === "vi" ? "Trang phục" : "Costume"}
                        {c.gender ? (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground/70">
                            {wardrobeGroupLabel(c.gender, c.gender_age, (c as { is_child?: boolean }).is_child)}
                          </span>
                        ) : null}
                      </label>
                      <Select
                        value=""
                        onChange={(e) => { if (e.target.value) updateChar(i, "costume", e.target.value); }}
                        options={wardrobeOptions(c.gender, c.gender_age, (c as { is_child?: boolean }).is_child).map((o) => ({ value: o.value, label: o.label }))}
                        placeholder={lang === "vi" ? "Chọn bộ trang phục…" : "Pick an outfit…"}
                      />
                      <Input
                        value={c.costume ?? ""}
                        onChange={(e) => updateChar(i, "costume", e.target.value)}
                        placeholder={lang === "vi" ? "hoặc tự nhập trang phục" : "or type a costume"}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      {lang === "vi" ? "Đặc điểm nhận dạng" : "Signature features"}
                    </label>
                    <Textarea
                      value={c.signature_features ?? ""}
                      onChange={(e) => updateChar(i, "signature_features", e.target.value)}
                      rows={2}
                      className="resize-none text-sm"
                    />
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                {lang === "vi"
                  ? "⚠️ Nếu giới tính/diện mạo sai so với ảnh bạn tải, sửa ở đây — nó sẽ áp dụng cho toàn bộ board."
                  : "⚠️ If the gender/look is wrong vs your photo, fix it here — it applies to every board."}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Location blueprints (Phòng biên tập): the structured source of every place */}
        <LocationBlueprintEditor
          draft={draft}
          lang={lang}
          onChange={(blueprints) => setDraft((d) => (d ? { ...d, location_blueprints: blueprints } : d))}
        />

        {/* Segments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Film className="h-4 w-4" /> {lang === "vi" ? "Các cảnh" : "Scenes"} ({draft.segments.length})
            </CardTitle>
            {genInput && (genInput.segment_count ?? 0) > draft.segments.length ? (
              <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
                <span>
                  {lang === "vi"
                    ? `Video dài: mới có ${draft.segments.length}/${genInput.segment_count} cảnh.`
                    : `Long video: ${draft.segments.length}/${genInput.segment_count} clips written.`}
                </span>
                <Button size="sm" variant="outline" onClick={continueLongDraft} disabled={extendingDraft} className="gap-1.5">
                  {extendingDraft ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  {lang === "vi" ? "Viết tiếp các cảnh còn lại" : "Write the remaining clips"}
                </Button>
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            {draft.segments.map((s, i) => (
              <div key={i} className={`space-y-2 rounded-lg border p-3 ${rewriteTarget === i ? "opacity-70" : ""}`}>
                <div className="flex items-center gap-2">
                  <Badge>#{s.segment_number}</Badge>
                  <Badge variant="secondary" className="uppercase">{s.marketing_role}</Badge>
                  {/* Per-shot frame mode: Auto (policy) / 1 frame / 2 frames (start+end).
                      HIDDEN via SHOW_FRAME_MODE_CONTROLS (locked to single keyframe). */}
                  {SHOW_FRAME_MODE_CONTROLS && (
                  <Select
                    value={frameModeOverrides[s.segment_number] ?? "auto"}
                    onChange={(e) =>
                      setFrameModeOverrides((prev) => ({
                        ...prev,
                        [s.segment_number]: e.target.value as FrameModeOverride,
                      }))
                    }
                    options={FRAME_MODE_OPTIONS[lang]}
                    className="h-7 w-auto text-xs"
                    title={
                      lang === "vi"
                        ? "Theo mặc định chung: dùng lựa chọn 'Số khung mỗi cảnh' ở trên (mặc định 1 khung). 1 ảnh = chỉ khung đầu. 2 ảnh = khung đầu + khung cuối (Veo nội suy chuyển động) — chỉ ép cho riêng cảnh này."
                        : "Project default: uses the 'Keyframes per shot' control above (default 1). 1 = start frame only. 2 = start + end (Veo interpolates the motion) — forces just this shot."
                    }
                  />
                  )}
                  {/* Per-shot seamless chain: continue this shot from the previous shot's last frame. */}
                  <Select
                    value={chainModeOverrides[s.segment_number] ?? "auto"}
                    onChange={(e) =>
                      setChainModeOverrides((prev) => ({
                        ...prev,
                        [s.segment_number]: e.target.value as "auto" | "on" | "off",
                      }))
                    }
                    options={CHAIN_MODE_OPTIONS[lang]}
                    className="h-7 w-auto text-xs"
                    title={
                      lang === "vi"
                        ? "Nối cảnh liền mạch: dựng khung đầu shot này TỪ frame cuối của shot trước. Tự động: chỉ nối khi cảnh tiếp diễn cùng một nơi (cut/khác nơi/đổi đồ = không nối)."
                        : "Seamless chain: build this shot's first frame FROM the previous shot's last frame. Auto: chains only when the shot continues in the same place (a cut / different place / wardrobe change never chains)."
                    }
                  />
                  <div className="ml-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1.5 text-xs"
                      disabled={rewriteTarget !== null}
                      onClick={() => rewriteScene(i)}
                      title={
                        lang === "vi"
                          ? "Không bắt buộc để lưu câu thoại. Chỉ bấm khi bạn muốn AI căn lại hành động + thời gian của riêng cảnh này theo thoại mới."
                          : "Not required to save dialogue. Use only when you want AI to re-time this scene's action around the new lines."
                      }
                    >
                      {rewriteTarget === i ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCw className="h-3.5 w-3.5" />
                      )}
                      {rewriteTarget === i
                        ? lang === "vi" ? "Đang viết lại..." : "Rewriting..."
                        : lang === "vi" ? "Căn lại cảnh theo thoại" : "Re-time scene to dialogue"}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    {lang === "vi" ? "Tiêu đề cảnh" : "Scene title"}
                  </label>
                  <Input value={s.title} onChange={(e) => updateSeg(i, "title", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    {lang === "vi" ? "Hành động (mô tả cảnh quay)" : "Action (motion)"}
                  </label>
                  <Textarea
                    value={s.motion_prompt ?? ""}
                    onChange={(e) => updateSeg(i, "motion_prompt", e.target.value)}
                    rows={2}
                    className="resize-none text-sm"
                  />
                </div>
                {draft.character_locks.length <= 1 ? (
                  // Single character → simple one-line dialogue.
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      {lang === "vi" ? "Lời thoại" : "Dialogue"}
                    </label>
                    <Input
                      value={s.dialogue ?? ""}
                      onChange={(e) => updateSeg(i, "dialogue", e.target.value)}
                      placeholder={lang === "vi" ? "(không có thoại)" : "(no dialogue)"}
                    />
                  </div>
                ) : (
                  // Multi-character → TURN-TAKING editor (up to 3 lines in one 10s clip).
                  (() => {
                    const turns = segTurns(s);
                    const configuredNames = new Set(
                      draft.character_locks.map((character) => character.name.trim()).filter(Boolean)
                    );
                    const sceneSpeakerNames = (s.characters_in_scene ?? []).filter((name) =>
                      configuredNames.has(name)
                    );
                    const invalidSpeakerNames = [
                      ...new Set(
                        turns
                          .map((turn) => turn.speaker.trim())
                          .filter((name) => name && !configuredNames.has(name))
                      ),
                    ];
                    const speakerOpts = [
                      { value: "", label: lang === "vi" ? "— Lồng tiếng —" : "— Voiceover —" },
                      ...invalidSpeakerNames.map((name) => ({
                        value: name,
                        label:
                          lang === "vi"
                            ? `⚠ ${name} — không có trong cài đặt`
                            : `⚠ ${name} — not in settings`,
                      })),
                      ...draft.character_locks.filter((c) => c.name).map((c) => ({ value: c.name, label: c.name })),
                    ];
                    return (
                      <div className="space-y-2 rounded-lg border border-dashed p-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-medium text-muted-foreground">
                            {lang === "vi" ? "Hội thoại trong cảnh (lần lượt, tối đa 3 lượt / 10s)" : "In-scene dialogue (turn-taking, max 3 lines / 10s)"}
                          </label>
                          {turns.length < 3 && (
                            <button
                              type="button"
                              className="rounded-full border border-input px-2 py-0.5 text-[11px] hover:border-primary/50"
                              onClick={() =>
                                setSegTurns(i, [
                                  ...turns,
                                  {
                                    speaker:
                                      sceneSpeakerNames[
                                        turns.length % Math.max(sceneSpeakerNames.length, 1)
                                      ] ?? "",
                                    text: "",
                                  },
                                ])
                              }
                            >
                              ➕ {lang === "vi" ? "Thêm lượt" : "Add turn"}
                            </button>
                          )}
                        </div>
                        {turns.length === 0 && (
                          <button
                            type="button"
                            className="w-full rounded border border-dashed border-input py-1.5 text-[11px] text-muted-foreground hover:border-primary/50"
                            onClick={() =>
                              setSegTurns(i, [{ speaker: sceneSpeakerNames[0] ?? "", text: "" }])
                            }
                          >
                            {lang === "vi" ? "➕ Thêm lời thoại cho cảnh này" : "➕ Add dialogue to this scene"}
                          </button>
                        )}
                        {turns.map((t, ti) => (
                          <div key={ti} className="flex items-start gap-1.5">
                            <span className="mt-2 text-[11px] font-semibold text-muted-foreground">{ti + 1}.</span>
                            <div className="w-32 shrink-0">
                              <Select
                                value={t.speaker ?? ""}
                                onChange={(e) => setSegTurns(i, turns.map((x, xi) => (xi === ti ? { ...x, speaker: e.target.value } : x)))}
                                options={speakerOpts}
                              />
                            </div>
                            <Input
                              value={t.text}
                              onChange={(e) => setSegTurns(i, turns.map((x, xi) => (xi === ti ? { ...x, text: e.target.value } : x)))}
                              placeholder={lang === "vi" ? "câu thoại..." : "line..."}
                              className="flex-1"
                            />
                            <button
                              type="button"
                              className="mt-1.5 rounded p-1 text-muted-foreground hover:text-destructive"
                              onClick={() => setSegTurns(i, turns.filter((_, xi) => xi !== ti))}
                              title={lang === "vi" ? "Xoá lượt" : "Remove"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <p className="text-[11px] text-muted-foreground">
                          {lang === "vi"
                            ? "Câu đang hiển thị sẽ tự đi vào prompt khi bấm 'Dựng Storyboard', không cần bấm nút căn lại. Chỉ bấm 'Căn lại cảnh theo thoại' nếu bạn muốn AI sửa hành động và thời gian cho khớp câu mới."
                            : "The lines shown here automatically go into the prompt when you click 'Build storyboard'; no extra save step is needed. Use 'Re-time scene to dialogue' only to update action and timing around the new lines."}
                        </p>
                      </div>
                    );
                  })()
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <Button variant="outline" onClick={() => setPhase("input")} className="gap-1">
            <ChevronLeft className="h-4 w-4" /> {lang === "vi" ? "Quay lại brief" : "Back to brief"}
          </Button>
          <Button onClick={buildStoryboardFromScript} disabled={rewriteTarget !== null} className="gap-2">
            <Sparkles className="h-4 w-4" /> {lang === "vi" ? "Dựng Storyboard" : "Build storyboard"}
          </Button>
        </div>
      </div>
    );
  }


  // ─── Result Phase ──────────────────────────────────────────────────

  if (phase === "result" && result) {
    const hasCharSheet = !!result.characterRefSheetUrl;
    const hasPoster = !!result.storyboardPosterUrl;
    const hasWarnings = result.warnings && result.warnings.length > 0;
    const resultSpeechContract = genInput
      ? buildSpeechManifestContract(genInput)
      : undefined;
    const resultVeoJson = buildVeoJson(result.breakdown, {
      aspectRatio: genInput?.aspect_ratio ?? "9:16",
      dialogueLanguage: genInput?.dialogue_language ?? "Vietnamese",
      narratorVoiceStyle: genInput?.narrator_voice_style,
      musicEnabled: genInput?.music_enabled,
      ambienceEnabled: genInput?.ambience_enabled,
      foleyEnabled: genInput?.foley_enabled,
      ambientAudio: genreAmbientAudio(genInput?.genre, genInput?.video_goal),
      hasLocationRef: (genInput?.background_images?.length ?? 0) > 0,
      characterReferenceNames: (genInput?.character_images ?? [])
        .filter((c) => (c.images?.length ?? 0) > 0)
        .map((c) => c.name),
      characterRepresentation:
        genInput?.character_representation ?? effectiveCharacterRepresentation,
      speechMode: resultSpeechContract?.mode,
      anonymousCharacters: resultSpeechContract?.anonymous_characters,
    });
    const resultJsonClips = Array.isArray((resultVeoJson as { clips?: unknown[] }).clips)
      ? ((resultVeoJson as { clips: unknown[] }).clips as unknown[])
      : [];
    const resultJsonLines = resultJsonClips.map((clip) => JSON.stringify(clip)).join("\n");
    const resultJsonBlocks = resultJsonClips
      .map((clip) => JSON.stringify(clip, null, 2))
      .join("\n\n");
    const exportReport = exportBundle?.report ?? null;
    const blockingExportFindings = (exportReport?.findings ?? []).filter(
      (finding) => finding.severity === "critical" || finding.severity === "high"
    );
    const blockingSceneNumbers = [
      ...new Set(
        blockingExportFindings
          .map((finding) => finding.segment_number)
          .filter((value): value is number => typeof value === "number")
      ),
    ].sort((a, b) => a - b);
    const softExportPolicy = assessSoftExportPolicy(exportReport, !!exportBundle?.manifest);
    const continuitySignature = continuityGateSignature(exportReport);
    const continuityGate = assessContinuityExportGate(exportReport, continuitySignature === continuityOverrideSignature);
    const continuityLog = exportBundle?.manifest?.continuity?.log ?? [];
    const exportReady = softExportPolicy.can_export && !continuityGate.blocked;
    const exportClean = softExportPolicy.status === "clean";
    const currentRepairAlreadyAttempted = attemptedExportRepairSignatures.includes(
      exportRepairSignature(exportReport)
    );
    const copyJson = (key: string, text: string) => {
      navigator.clipboard.writeText(text);
      setCopiedJson(key);
      setTimeout(() => setCopiedJson(null), 2000);
    };
    const resultCharacterRepresentation =
      genInput?.character_representation ?? effectiveCharacterRepresentation;
    const stylizedProject = isStylizedCharacterRepresentation(resultCharacterRepresentation);
    const resultThumbnailAspect = genInput?.thumbnail_aspect_ratio ?? thumbnailAspectRatio;
    const socialPosts = result.breakdown.social_posts;
    const socialPostText = (platform: "tiktok" | "youtube_shorts" | "facebook_reel") => {
      if (!socialPosts) return "";
      if (platform === "youtube_shorts") {
        const post = socialPosts.youtube_shorts;
        return [`TIÊU ĐỀ: ${post.title}`, post.description, (post.hashtags ?? []).join(" ")]
          .filter(Boolean)
          .join("\n\n");
      }
      const post = socialPosts[platform];
      return [post.caption, (post.hashtags ?? []).join(" ")].filter(Boolean).join("\n\n");
    };

    return (
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{result.breakdown.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{result.breakdown.synopsis}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{result.breakdown.segments.length} {L("segments")}</Badge>
              <Badge variant="secondary">≈{result.breakdown.total_duration_seconds}s</Badge>
              {result.breakdown.mood_tags.map((tag) => (
                <Badge key={tag} variant="outline">{tag}</Badge>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <LangToggle />
            <Button
              variant="outline"
              onClick={downloadAllFrames}
              disabled={zipping || !exportReady}
              title={!exportReady ? (lang === "vi" ? "Manifest chưa biên dịch được" : "Manifest could not be compiled") : undefined}
              className="gap-2"
            >
              {zipping ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {L("downloadAll")}
            </Button>
            <Button onClick={() => { setPhase("input"); setResult(null); setStep(0); }} className="gap-2">
              <RotateCw className="h-4 w-4" /> {L("newStoryboard")}
            </Button>
          </div>
        </div>

        {/* Warnings */}
        {hasWarnings && (
          <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-4 dark:border-yellow-600 dark:bg-yellow-950">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-600" />
              <div className="text-sm">
                <p className="font-medium text-yellow-800 dark:text-yellow-200">
                  {lang === "vi" ? "Cảnh báo trong quá trình tạo:" : "Warnings during generation:"}
                </p>
                <ul className="mt-1 list-disc pl-4 text-yellow-700 dark:text-yellow-300">
                  {result.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* How to use */}
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Film className="h-5 w-5 text-primary" />
              {L("howToTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm">
              {[L("howToStep1"), L("howToStep2"), L("howToStep3"), L("howToStep4")].map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        {/* Nano Flow: export the manifest for the AutoFlow Reel extension. */}
        <Card className="border-emerald-400/50 bg-emerald-50/60 dark:border-emerald-600/50 dark:bg-emerald-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Package className="h-5 w-5 text-emerald-600" />
              {lang === "vi" ? "Xuất cho Extension (Nano Flow)" : "Export for Extension (Nano Flow)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {lang === "vi"
                ? "Gửi kịch bản + prompt sang extension AutoFlow Reel để tạo ảnh storyboard bằng nano banana miễn phí trong Google Flow. Không cần tải ảnh lên ở đây."
                : "Send the script + prompts to the AutoFlow Reel extension to generate storyboard images with free nano banana in Google Flow. No image upload needed here."}
            </p>
            {exportClean ? (
              <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200">
                {lang === "vi"
                  ? `✓ Export sạch — JSON, Extension và ZIP đã mở.${exportReport && exportReport.counts.medium > 0 ? ` Có ${exportReport.counts.medium} cảnh báo Medium không chặn xuất.` : ""}`
                  : `✓ Export clean — JSON, Extension and ZIP are enabled.${exportReport && exportReport.counts.medium > 0 ? ` ${exportReport.counts.medium} Medium advisories do not block export.` : ""}`}
              </div>
            ) : (
              <div className={`space-y-3 rounded-md border p-3 text-xs ${exportAttempted ? "border-red-400 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/40 dark:text-red-100" : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"}`}>
                <div>
                  <p className="font-semibold">
                    {continuityGate.blocked
                      ? lang === "vi"
                        ? "Export đang bị khóa vì còn lỗi liên tục (ô đỏ bên dưới). Các lỗi khác chỉ là cảnh báo."
                        : "Export is locked by continuity issues (red box below). Other findings are warnings only."
                      : lang === "vi"
                        ? "Export vẫn mở. Bạn có thể sửa để tăng chất lượng hoặc xuất ngay kèm cảnh báo."
                        : "Export remains available. Repair to improve quality or export now with warnings."}
                  </p>
                  <p className="mt-1 text-[11px] opacity-80">
                    {lang === "vi"
                      ? "Thumbnail và ảnh hiện có không bị tạo lại. Kiểm tra lại miễn phí; cùng một bộ lỗi không được gọi AI lặp để tránh tốn token."
                      : "Existing thumbnail/images are not regenerated. Re-checking is free; an unchanged finding set is never sent to AI twice."}
                  </p>
                </div>
                {exportRepairProgress ? (
                  <div className="rounded border border-current/20 bg-white/50 p-2 dark:bg-black/10">
                    <div className="mb-1 flex items-center justify-between font-medium">
                      <span>{lang === "vi" ? "Mức cải thiện sau sửa" : "Repair improvement"}</span>
                      <span>{exportRepairProgress.percent}%</span>
                    </div>
                    <Progress value={exportRepairProgress.percent} className="h-2" />
                    <p className="mt-1 text-[11px] opacity-80">
                      {lang === "vi"
                        ? `Đã xử lý ${exportRepairProgress.fixed}/${exportRepairProgress.before} lỗi; còn ${exportRepairProgress.after}.`
                        : `Resolved ${exportRepairProgress.fixed}/${exportRepairProgress.before}; ${exportRepairProgress.after} remain.`}
                    </p>
                  </div>
                ) : null}
                <div className="max-h-56 space-y-1 overflow-auto rounded border border-current/20 bg-white/40 p-2 dark:bg-black/10">
                  {blockingExportFindings.map((finding, index) => (
                    <div key={`${finding.code}-${finding.segment_number ?? "project"}-${index}`}>
                      <span className="font-semibold">{finding.code}</span>
                      {finding.segment_number ? ` · ${lang === "vi" ? "Cảnh" : "Scene"} ${finding.segment_number}` : " · Project"}
                      {` — ${finding.message}`}
                      {finding.evidence ? <div className="pl-3 opacity-75">↳ {finding.evidence}</div> : null}
                    </div>
                  ))}
                  {blockingExportFindings.length === 0 && exportBundle?.error ? (
                    <div>{exportBundle.error}</div>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setExportCheckVersion((version) => version + 1)}
                    disabled={exportRepairTarget !== null}
                    className="gap-1.5"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {lang === "vi" ? "Kiểm tra lại miễn phí" : "Free re-check"}
                  </Button>
                  {blockingSceneNumbers.map((segmentNumber) => (
                    <Button
                      key={segmentNumber}
                      variant="outline"
                      size="sm"
                      onClick={() => repairExportAtSource(segmentNumber)}
                      disabled={exportRepairTarget !== null || currentRepairAlreadyAttempted}
                      className="gap-1.5"
                    >
                      {exportRepairTarget === segmentNumber ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
                      {lang === "vi" ? `Sửa tại chỗ cảnh ${segmentNumber} (tối đa 1 lượt AI)` : `Repair scene ${segmentNumber} (max 1 AI call)`}
                    </Button>
                  ))}
                  {blockingExportFindings.length > 0 && (
                    <Button
                      size="sm"
                      onClick={() => repairExportAtSource()}
                      disabled={exportRepairTarget !== null || currentRepairAlreadyAttempted}
                      className="gap-1.5"
                    >
                      {exportRepairTarget === "all" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {lang === "vi" ? "Sửa tất cả để tăng chất lượng (1 batch AI tối đa)" : "Repair all to improve quality (max 1 AI batch)"}
                    </Button>
                  )}
                  {currentRepairAlreadyAttempted ? (
                    <span className="self-center text-[11px] opacity-75">
                      {lang === "vi"
                        ? "Đã thử bộ lỗi hiện tại — khóa gọi lại AI để tránh tốn token; export vẫn dùng được."
                        : "This finding set was already attempted—repeat AI is locked; export remains available."}
                    </span>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDraft(result.breakdown);
                      setPhase("script");
                    }}
                    disabled={exportRepairTarget !== null}
                    className="gap-1.5"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {lang === "vi" ? "Quay lại sửa thủ công" : "Back to manual editing"}
                  </Button>
                </div>
              </div>
            )}
            {continuityGate.findings.length > 0 ? (
              <div className={`space-y-2 rounded-md border p-3 text-xs ${continuityGate.blocked ? "border-red-400 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/40 dark:text-red-100" : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"}`}>
                <p className="font-semibold">
                  {continuityGate.blocked
                    ? lang === "vi"
                      ? `🎬 Thư ký trường quay đang khóa xuất: còn ${continuityGate.findings.length} lỗi liên tục (đồ đạc / máy quay / World Key). Bấm "Sửa tại chỗ" ở trên để AI sửa đúng cảnh đó.`
                      : `🎬 The script supervisor locks the export: ${continuityGate.findings.length} continuity issue(s) remain. Use the repair buttons above.`
                    : lang === "vi"
                      ? "Bạn đã chọn vẫn xuất với các lỗi liên tục dưới đây — clip có thể bị xê dịch đồ đạc."
                      : "You chose to export with the continuity issues below — props may drift."}
                </p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {continuityGate.findings.map((finding, index) => (
                    <li key={`${finding.code}-${finding.segment_number ?? "p"}-${index}`}>
                      <span className="font-semibold">{finding.code}</span>
                      {finding.segment_number ? ` · ${lang === "vi" ? "Cảnh" : "Scene"} ${finding.segment_number}` : ""}
                      {` — ${finding.message}`}
                    </li>
                  ))}
                </ul>
                {continuityGate.blocked ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (window.confirm(lang === "vi"
                        ? "Vẫn xuất khi còn lỗi liên tục? Clip có thể bị xê dịch bàn ghế / đồ vật như trước."
                        : "Export anyway with continuity issues? Props may drift in the clips.")) {
                        setContinuityOverrideSignature(continuitySignature);
                        setExportAttempted(false);
                      }
                    }}
                    className="gap-1.5"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {lang === "vi" ? "Vẫn xuất (tôi chịu rủi ro)" : "Export anyway"}
                  </Button>
                ) : null}
              </div>
            ) : null}
            <label className="flex items-start gap-2 text-xs">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={continuityEndFrames}
                onChange={(event) => setContinuityEndFrames(event.target.checked)}
              />
              <span>
                {lang === "vi"
                  ? "🎞️ Khung cuối cho shot có đồ di chuyển (thử nghiệm): tạo thêm 1 ảnh trạng thái cuối và quay video từ khung đầu → khung cuối, để đồ vật dừng đúng chỗ. Tốn thêm 1 ảnh mỗi shot đó; shot có thoại có thể kém khớp môi hơn."
                  : "🎞️ End frame for shots where a prop moves (experimental): one extra end-state image and a start → end video so the prop ends in the right place. Costs one extra image per such shot; lip-sync in dialogue shots may be weaker."}
              </span>
            </label>
            {continuityLog.length > 0 ? (
              <details className="rounded-md border border-emerald-300/60 bg-white/60 p-2 text-xs dark:border-emerald-700/60 dark:bg-black/10">
                <summary className="cursor-pointer font-semibold">
                  {lang === "vi" ? "📋 Sổ liên tục — thư ký trường quay (World Key, đạo cụ, máy quay từng shot)" : "📋 Continuity log — script supervisor"}
                </summary>
                <div className="mt-2 max-h-80 space-y-2 overflow-auto">
                  {continuityLog.map((row) => (
                    <div key={row.shot_id} className="rounded border border-current/10 p-2">
                      <p className="font-semibold">
                        SHOT {String(row.shot_index).padStart(2, "0")} · {lang === "vi" ? "máy quay" : "camera"} {row.camera_path || "—"}
                        {row.camera_locked ? (lang === "vi" ? " · đã khóa khung mở đầu" : " · opening framing held") : ""}
                        {row.end_frame ? (lang === "vi" ? " · có khung cuối" : " · end frame") : ""}
                      </p>
                      {row.moves.map((line, i) => <p key={`m${i}`}>↪ {line}</p>)}
                      {row.touched.map((line, i) => <p key={`t${i}`}>✋ {line}</p>)}
                      <p className="opacity-80">{lang === "vi" ? "Đứng yên" : "Stays put"}: {row.stays.join(", ") || "—"}</p>
                      {row.new_elements.length ? <p className="opacity-80">{lang === "vi" ? "Yếu tố mới" : "New elements"}: {row.new_elements.join(", ")}</p> : null}
                      {row.repairs.map((line, i) => <p key={`r${i}`} className="text-emerald-700 dark:text-emerald-300">✔ {line}</p>)}
                    </div>
                  ))}
                </div>
              </details>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button onClick={pushNanoToExtension} disabled={!exportReady || exportRepairTarget !== null} className="gap-2">
                {nanoPushed ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                {nanoPushed
                  ? lang === "vi" ? "Đã gửi" : "Sent"
                  : lang === "vi" ? "Gửi sang Extension" : "Push to Extension"}
              </Button>
              <Button variant="outline" onClick={downloadNanoManifest} disabled={!exportReady || exportRepairTarget !== null} className="gap-2">
                <Download className="h-4 w-4" />
                {lang === "vi" ? "Tải manifest (.nanoflow.json)" : "Download manifest (.nanoflow.json)"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Character Reference Sheet — only shown if one was generated.
            (The per-board flow no longer produces a separate sheet; each board
            carries its own character-ref strip, so we don't show a failure
            card when it's intentionally absent.) */}
        {hasCharSheet && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5" />
                  {lang === "vi" ? "Bảng Tham Chiếu Nhân Vật" : "Character Reference Sheet"}
                </CardTitle>
                <Button variant="outline" size="sm" onClick={() => downloadImage(result.characterRefSheetUrl!, `character-ref-${toAsciiSlug(result.breakdown.title)}.png`)} className="gap-1.5">
                  <Download className="h-3.5 w-3.5" />
                  {lang === "vi" ? "Tải ảnh" : "Download"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <img src={result.characterRefSheetUrl!} alt="Character Reference Sheet" className="w-full" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Storyboard Poster */}
        {hasPoster ? (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ImageIcon className="h-5 w-5" />
                  {lang === "vi" ? "Bảng Storyboard Tổng (Sheet + Action + Lời thoại)" : "Master Board (Sheet + Action + Dialogue)"}
                </CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={regenTarget !== null} onClick={() => regenerateBoard("master")} className="gap-1.5">
                    {regenTarget === "master" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
                    {lang === "vi" ? "Tạo lại" : "Redo"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadImage(result.storyboardPosterUrl!, `storyboard-${toAsciiSlug(result.breakdown.title)}.png`)} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    {lang === "vi" ? "Tải ảnh" : "Download"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <img src={result.storyboardPosterUrl!} alt="Storyboard Poster" className="w-full" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {lang === "vi"
                  ? "Đây là storyboard tổng duy nhất để duyệt toàn bộ video. Không dùng nguyên bảng nhiều ô làm start frame; khi cần Frames-to-Video, crop đúng ô cảnh từ bảng này mà không tốn thêm lượt tạo ảnh AI."
                  : "This is the single master storyboard for reviewing the whole video. Do not use the full multi-panel sheet as a start frame; crop the matching panel for Frames-to-Video without paying for another AI image."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              <ImageIcon className="mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">
                {lang === "vi" ? "Bảng Storyboard Tổng — chưa tạo được" : "Master Board — not generated yet"}
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                {lang === "vi"
                  ? "Bảng tổng chỉ dùng để duyệt bố cục và tính liên tục, không phải ảnh start frame cho Flow."
                  : "The master sheet is only for layout and continuity review, not a Flow start frame."}
              </p>
              {boardErrors["master"] && (
                <p className="mt-1 max-w-md text-xs text-destructive/80">{boardErrors["master"]}</p>
              )}
              <Button variant="outline" size="sm" disabled={regenTarget !== null} onClick={() => regenerateBoard("master")} className="mt-3 gap-1.5">
                {regenTarget === "master" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
                {lang === "vi" ? "Tạo bảng tổng" : "Generate master board"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Script- and medium-locked thumbnail / video cover */}
        {result.thumbnailUrl ? (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ImageIcon className="h-5 w-5" />
                  {lang === "vi"
                    ? `Thumbnail ${resultThumbnailAspect} (bìa video)`
                    : `${resultThumbnailAspect} Thumbnail (video cover)`}
                </CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={regenTarget !== null} onClick={() => regenerateBoard("thumbnail")} className="gap-1.5">
                    {regenTarget === "thumbnail" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
                    {lang === "vi" ? "Tạo lại" : "Redo"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadImage(result.thumbnailUrl!, `thumbnail-${toAsciiSlug(result.breakdown.title)}.png`)} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    {lang === "vi" ? "Tải ảnh" : "Download"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mx-auto max-w-xs overflow-hidden rounded-lg border">
                <img src={result.thumbnailUrl!} alt="Video thumbnail" className="w-full" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {lang === "vi"
                  ? stylizedProject
                    ? "Bìa lấy đúng hook, nhân vật và bối cảnh từ kịch bản; giữ nguyên phong cách người que/hoạt hình đã chọn, không chuyển thành người thật hoặc mẫu meme không liên quan. Ảnh được kèm trong ZIP."
                    : "Bìa lấy đúng hook và thế giới của video; kiểm tra tiêu đề, nhân vật và sản phẩm trước khi tải. Ảnh được kèm trong ZIP."
                  : stylizedProject
                    ? "The cover uses the script's real hook, cast and setting in the selected stick-figure/stylized medium, without live-action or unrelated meme drift. Included in the ZIP."
                    : "The cover uses the video's real hook and world; verify the headline, cast and product before download. Included in the ZIP."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              <ImageIcon className="mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">
                {lang === "vi"
                  ? `Thumbnail ${resultThumbnailAspect} — bìa video (tuỳ chọn)`
                  : `${resultThumbnailAspect} Thumbnail — video cover (optional)`}
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                {lang === "vi"
                  ? stylizedProject
                    ? "Tạo bìa từ hook thật của kịch bản, cùng nhân vật, bối cảnh và ngôn ngữ tạo hình người que/hoạt hình đã chọn. Không dùng người thật, phông trắng mặc định hoặc meme không thuộc câu chuyện."
                    : "Tạo một bìa bắt mắt từ đúng hook, nhân vật, bối cảnh và sản phẩm của video."
                  : stylizedProject
                    ? "Create a cover from the script's real hook in the selected stick-figure/stylized character and world language—never live action, a default blank board or an unrelated meme."
                    : "Create a strong cover from the video's actual hook, cast, setting and product."}
              </p>
              {boardErrors["thumbnail"] && (
                <p className="mt-1 max-w-md text-xs text-destructive/80">{boardErrors["thumbnail"]}</p>
              )}
              <Button variant="outline" size="sm" disabled={regenTarget !== null} onClick={() => regenerateBoard("thumbnail")} className="mt-3 gap-1.5">
                {regenTarget === "thumbnail" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {lang === "vi" ? "Tạo thumbnail" : "Generate thumbnail"}
              </Button>
            </CardContent>
          </Card>
        )}

        {socialPosts && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Send className="h-5 w-5" />
                {lang === "vi" ? "Nội dung đăng mạng xã hội" : "Social media post content"}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-3">
              {([
                ["tiktok", "TikTok"],
                ["youtube_shorts", "YouTube Shorts"],
                ["facebook_reel", "Facebook Reels"],
              ] as const).map(([platform, label]) => {
                const text = socialPostText(platform);
                const copyKey = `social-${platform}`;
                return (
                  <div key={platform} className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="font-semibold">{label}</h3>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyJson(copyKey, text)}
                        className="gap-1.5"
                      >
                        {copiedJson === copyKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {lang === "vi" ? "Sao chép" : "Copy"}
                      </Button>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{text}</p>
                  </div>
                );
              })}
              <p className="text-xs text-muted-foreground lg:col-span-3">
                {lang === "vi"
                  ? stylizedProject
                    ? "Nội dung bám đúng hook, hành động và bài học của kịch bản người que; không tự thêm tên riêng, lời thoại nhân vật hoặc một thông điệp khác. Bản TXT vẫn được kèm trong ZIP."
                    : "Nội dung được viết theo đúng câu chuyện và vẫn được kèm trong ZIP."
                  : stylizedProject
                    ? "Posts stay faithful to the stick-figure story's hook, action and earned lesson, without invented names, character dialogue or a different message. The TXT file remains included in the ZIP."
                    : "Posts follow the actual story and remain included in the ZIP."}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Segments — the core: per-8s first frame + motion prompt */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Film className="h-5 w-5" />
            <h2 className="text-lg font-bold">{L("segmentsTitle")}</h2>
          </div>
          <p className="mb-2 text-sm text-muted-foreground">{L("segmentsHint")}</p>
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-xs text-primary">
            <RotateCw className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {lang === "vi"
                ? "Duyệt chất lượng từng ảnh trước khi xuất. Board nào chưa nét/chưa giống nhân vật, bấm nút Tạo lại ↻ trên thẻ đó để vẽ lại riêng board ấy — không phải dựng lại toàn bộ. Ưng hết thì mới tải ZIP."
                : "Review each board's quality before exporting. If a board is soft or off-model, hit the Redo ↻ button on that card to re-render just that one — no need to rebuild everything. Download the ZIP once you're happy."}
            </span>
          </div>

          <div className="grid gap-4">
            {result.breakdown.segments.map((seg) => (
              <Card key={seg.segment_number} className="overflow-hidden">
                <div className="relative aspect-[16/9] bg-black/90">
                  {seg.first_frame_url ? (
                    <img src={seg.first_frame_url} alt={`Segment ${seg.segment_number}`} className="h-full w-full object-contain" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1 px-4 text-center text-muted-foreground">
                      <ImageIcon className="h-6 w-6 opacity-50" />
                      <span className="text-xs">{lang === "vi" ? "Frame lỗi" : "Frame failed"}</span>
                      {boardErrors[`seg-${result.breakdown.segments.indexOf(seg)}`] && (
                        <span className="mt-0.5 max-w-full text-[10px] leading-tight text-destructive/80">
                          {boardErrors[`seg-${result.breakdown.segments.indexOf(seg)}`]}
                        </span>
                      )}
                      <span className="mt-1 text-[10px] opacity-70">
                        {lang === "vi" ? "Bấm ↻ để thử lại" : "Press ↻ to retry"}
                      </span>
                    </div>
                  )}
                  <Badge className="absolute left-2 top-2">#{seg.segment_number}</Badge>
                  <Badge variant="secondary" className="absolute right-2 top-2 uppercase">{seg.marketing_role}</Badge>
                  <Badge variant="outline" className="absolute bottom-2 left-2 bg-background/80 text-[10px]">
                    {lang === "vi" ? "Board (storyboard)" : "Board (storyboard)"}
                  </Badge>
                  <Badge variant="outline" className="absolute bottom-2 right-2 bg-background/80">{seg.duration_seconds}s</Badge>
                </div>
                <CardContent className="space-y-3 p-3">
                  <div>
                    <p className="text-sm font-semibold">{seg.title}</p>
                    {seg.beats?.[0]?.beat && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <span className="font-semibold">{L("actionLabel")}:</span> {seg.beats[0].beat}
                      </p>
                    )}
                    {seg.dialogue && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <span className="font-semibold">{L("dialogueLabel")}:</span>{" "}
                        <span className="italic">&ldquo;{seg.dialogue}&rdquo;</span>
                      </p>
                    )}
                  </div>

                  {seg.beats && seg.beats.length > 0 && (
                    <ul className="space-y-0.5">
                      {seg.beats.map((b, i) => (
                        <li key={i} className="text-[11px] text-muted-foreground">
                          <span className="font-mono text-primary">{b.camera}</span> — {b.beat}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="rounded-md bg-muted p-2">
                    <p className="mb-1 text-[10px] font-semibold uppercase text-muted-foreground">{L("motionPrompt")}</p>
                    <p className="text-[11px] leading-relaxed">{seg.full_prompt ?? seg.motion_prompt}</p>
                  </div>

                  {seg.continuity_note && (
                    <p className="text-[10px] text-muted-foreground">
                      <span className="font-semibold">{L("continuity")}:</span> {seg.continuity_note}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-1.5"
                      onClick={() => copySegmentPrompt(seg.segment_number, seg.full_prompt ?? seg.motion_prompt)}
                    >
                      {copiedSeg === seg.segment_number ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedSeg === seg.segment_number ? (lang === "vi" ? "Đã copy" : "Copied") : L("copyPrompt")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      disabled={regenTarget !== null}
                      title={lang === "vi" ? "Chưa ưng? Vẽ lại board này" : "Not happy? Re-render this board"}
                      onClick={() => regenerateBoard(result.breakdown.segments.indexOf(seg))}
                    >
                      {regenTarget === result.breakdown.segments.indexOf(seg) ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCw className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    {seg.first_frame_url && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => downloadImage(seg.first_frame_url!, `board_${String(seg.segment_number).padStart(2, "0")}.png`)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  {/* Optional clean keyframe for users who want an extra AI-generated start frame. */}
                  <div className="rounded-md border-2 border-primary/50 bg-primary/5 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase text-primary">
                        {lang === "vi" ? "Keyframe sạch tùy chọn" : "Optional clean keyframe"}
                      </p>
                      <div className="flex gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={keyframeBusy !== null}
                          onClick={() => genKeyframe(result.breakdown.segments.indexOf(seg))}
                          className="h-7 gap-1.5 text-[11px]"
                        >
                          {keyframeBusy === result.breakdown.segments.indexOf(seg) ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCw className="h-3 w-3" />
                          )}
                          {seg.keyframe_url
                            ? lang === "vi" ? "Tạo lại" : "Redo"
                            : lang === "vi" ? "Tạo keyframe" : "Generate keyframe"}
                        </Button>
                        {seg.keyframe_url && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1.5 text-[11px]"
                            onClick={() => downloadImage(seg.keyframe_url!, `keyframe_${String(seg.segment_number).padStart(2, "0")}.jpg`)}
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {seg.keyframe_url ? (
                      <img src={seg.keyframe_url} alt={`Keyframe ${seg.segment_number}`} className="mt-2 w-full rounded border" />
                    ) : (
                      <div className="mt-2 flex aspect-video items-center justify-center gap-1.5 rounded border border-dashed text-[10px] text-muted-foreground">
                        {keyframeBusy === result.breakdown.segments.indexOf(seg) ? (
                          <><Loader2 className="h-3.5 w-3.5 animate-spin" /> {lang === "vi" ? "Đang tạo..." : "Generating..."}</>
                        ) : (
                          <span>{lang === "vi" ? "Chưa tạo (không bắt buộc)" : "Not generated (optional)"}</span>
                        )}
                      </div>
                    )}
                    <p className="mt-1 text-[10px] font-medium text-primary/80">
                      {lang === "vi"
                        ? "Không bắt buộc tạo ảnh này. Bạn có thể dùng prompt JSON với Text-to-Video/Ingredients hoặc crop ô cảnh từ storyboard tổng để tiết kiệm chi phí."
                        : "This image is optional. Use the JSON prompt with Text-to-Video/Ingredients or crop the scene panel from the master storyboard to save cost."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Structured Flow/Veo JSON prompts */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Film className="h-5 w-5" />
                  {lang === "vi" ? "Prompt JSON cho Flow / Veo" : "Flow / Veo JSON prompts"}
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Mỗi object là một cảnh độc lập. Copy hàng loạt dùng JSONL: đúng một prompt trên mỗi dòng để công cụ batch tự chia."
                    : "Each object is one independent scene. Bulk copy uses JSONL: exactly one prompt per line for automatic batch splitting."}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyJson("all", resultJsonLines)}
                className="gap-1.5"
              >
                {copiedJson === "all" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedJson === "all"
                  ? lang === "vi" ? "Đã copy" : "Copied"
                  : lang === "vi" ? "Copy hàng loạt JSONL" : "Copy all JSONL"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {resultJsonClips.map((clip, index) => {
                const key = `scene-${index + 1}`;
                return (
                  <Button
                    key={key}
                    variant="outline"
                    size="sm"
                    onClick={() => copyJson(key, JSON.stringify(clip, null, 2))}
                    className="gap-1.5"
                  >
                    {copiedJson === key ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedJson === key
                      ? lang === "vi" ? `Đã copy cảnh ${index + 1}` : `Copied scene ${index + 1}`
                      : lang === "vi" ? `Copy cảnh ${index + 1}` : `Copy scene ${index + 1}`}
                  </Button>
                );
              })}
            </div>
            <pre className="max-h-96 overflow-auto whitespace-pre rounded-lg bg-muted p-4 text-xs font-mono">
              {resultJsonBlocks}
            </pre>
          </CardContent>
        </Card>

        {/* Assembly Guide */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Film className="h-5 w-5" />
                {L("assemblyGuide")}
              </CardTitle>
              <Button variant="outline" size="sm" onClick={copyVideoPrompt} className="gap-1.5">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? (lang === "vi" ? "Đã copy" : "Copied") : "Copy"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-4 text-xs font-mono">
              {result.videoPrompt}
            </pre>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Input Phase (Wizard) ──────────────────────────────────────────

  // Genre is the hard router: every place that changes it (the select and the
  // writers' room hand-off) goes through here so the side effects stay identical.
  const changeGenre = (g: string) => {
    if (genre === "nature" && g !== "nature" && characterRepresentation === "none") {
      setCharacterRepresentation("auto");
    }
    setGenre(g);
    // Reset only the new route axes to AUTO so the selected
    // topic can compile its own structure without stale DNA.
    setStoryFormat("auto");
    setVisualInterpretation("auto");
    // Keep the user's camera picks that the new genre still offers
    // (they used to be wiped silently on every genre change).
    {
      const allowed = new Set(genreProductionProfile(g as Genre).allowed_camera_profiles);
      const kept = directingProfiles.filter((id) => allowed.has(id));
      setDirectingProfiles(kept);
      setDirectingProfile(kept[0] ?? "auto");
    }
    // Genre is the hard router. Reset stale specialist goals so
    // Cooking can never leak into numerology/film/etc.
    if (g === "numerology") {
      setVideoGoal("numerology");
      setAudienceGoal("reflection");
    }
    else if (g === "health") {
      setVideoGoal("health");
      setAudienceGoal("explain");
    }
    else if (g === "psychology") {
      setVideoGoal("psychology");
      setAudienceGoal("reflection");
    }
    else if (g === "life_wisdom") {
      setVideoGoal("storytelling");
      setAudienceGoal("reflection");
    }
    else if (g === "cooking") {
      setVideoGoal("cooking");
      setAudienceGoal("retention");
      setSegmentCount(6);
      setForceVietnameseDialogue(false);
      setAspectRatio("9:16");
    }
    else if (g === "fitness") {
      setVideoGoal("fitness");
      setAudienceGoal("explain");
    }
    else if (g === "nature") {
      setVideoGoal("documentary_story");
      setAudienceGoal("retention");
      setCharacterRepresentation("none");
    }
    else if (["education", "finance", "tech"].includes(g)) {
      setVideoGoal("educational");
      setAudienceGoal("explain");
    }
    else if (AD_GENRES.has(g)) {
      setVideoGoal("product_ad");
      setAudienceGoal("action");
    }
    else {
      setVideoGoal("storytelling");
      setAudienceGoal(["comedy", "action", "horror", "thriller"].includes(g) ? "retention" : "empathy");
    }
    setContentSubtype("");
    setToneSel("auto");
    setNarratorVoiceSel("auto");
  };

  // Writers' room hand-off: the approved shot script is kept verbatim (one
  // CẢNH per 10-second segment) and the cast/genre/look follow the chosen plan.
  const applyWritersRoom = (patch: RoomFormPatch) => {
    if (patch.genre && GENRE_OPTIONS.vi.some((o) => o.value === patch.genre)) changeGenre(patch.genre);
    if (patch.style && STYLE_OPTIONS.vi.some((o) => o.value === patch.style)) setStyle(patch.style as StoryboardStyle);
    if (patch.characterRepresentation) setCharacterRepresentation(patch.characterRepresentation as CharacterRepresentation);
    setStoryIdea(patch.storyIdea);
    setScriptTreatment("preserve");
    setSegmentCount(Math.max(1, patch.segmentCount));
    setVoiceOverEnabled(patch.voiceOver);
    setCharacterDialogueEnabled(patch.dialogue);
    if (patch.characters.length) {
      // Family reel: the room's cast keeps the card's family looks and the kid's photo.
      const family = cuteKids ? familyCast(cuteKids) : [];
      setCharacters(patch.characters.map((c) => {
        const member = family.find((m) => m.name.trim().toLowerCase() === c.name.trim().toLowerCase());
        const kidPhoto = member && member === family[0] ? cuteKidsPhoto.slice(0, 1) : [];
        return {
          name: c.name,
          role: c.role,
          appearance: c.appearance || member?.appearance || "",
          bodyType: "standard" as const,
          isChild: c.isChild || member?.isChild === true,
          images: kidPhoto,
          ...(kidPhoto.length ? { hasRealPhoto: true } : {}),
        };
      }));
    }
    if (cuteKids) setAspectRatio("9:16");
    setRoomSeed(null);
    setShowWritersRoom(false);
  };

  // "Bé cưng viral" card → the form: family sitcom, the kid first in a locked
  // family cast (no photo = one AI kid built from text and reused every shot),
  // age-true dialogue on, voice-over off, vertical 9:16.
  const applyCuteKids = (config: CuteKidsConfig, kidPhoto: UploadedImage[]) => {
    changeGenre("sitcom");
    if (isStylizedCharacterRepresentation(characterRepresentation)) setCharacterRepresentation("auto");
    setStoryIdea(cuteKidsStoryIdea(config));
    setScriptTreatment("polish");
    setCharacters(familyCast(config).map((member, i) => {
      const photo = i === 0 ? kidPhoto.slice(0, 1) : [];
      return {
        name: member.name,
        role: member.role,
        appearance: member.appearance,
        bodyType: "standard" as const,
        isChild: member.isChild,
        images: photo,
        ...(photo.length ? { hasRealPhoto: true } : {}),
        makeup: "auto" as const,
      };
    }));
    setSegmentCount(config.shots);
    // An explicit camera grammar keeps the full camera block in every clip
    // (selected grammar + timed camera path per beat + directing laws).
    const kidsCamera: DirectingProfileId[] = config.filming === "phone" ? ["handheld_vlog", "reaction_comedy"] : ["reaction_comedy", "everyday_naturalism"];
    setDirectingProfiles(kidsCamera);
    setDirectingProfile(kidsCamera[0]!);
    setCharacterDialogueEnabled(true);
    // Teach mode with a narrator takeaway: dialogue + one short voice-over at the end.
    setVoiceOverEnabled(config.goal === "teach" && config.takeaway !== "parent");
    setAspectRatio("9:16");
    setCuteKids(config);
    setCuteKidsPhoto(kidPhoto.slice(0, 1));
    setFamilyDrama(null);
    setOfficeDrama(null);
    setQuoteStory(null);
  };

  // "Chuyện nhà" card → the form: a family drama, the lesson's cast locked from
  // text, 6–18 clips (long videos are written in parts), dialogue on, the
  // narrator only for the awakening at the end, vertical 9:16.
  const applyFamilyDrama = (config: FamilyDramaConfig) => {
    changeGenre("drama");
    if (isStylizedCharacterRepresentation(characterRepresentation)) setCharacterRepresentation("auto");
    setStoryIdea(familyDramaStoryIdea(config));
    setScriptTreatment("polish");
    setCharacters(familyDramaCast(config).map((member) => ({
      name: member.name,
      role: member.label,
      appearance: member.appearance,
      bodyType: "standard" as const,
      isChild: member.isChild,
      images: [],
      makeup: "auto" as const,
    })));
    setSegmentCount(config.shots);
    const familyCamera: DirectingProfileId[] = config.filming === "phone" ? ["everyday_naturalism", "handheld_vlog"] : ["cinematic_drama", "everyday_naturalism"];
    setDirectingProfiles(familyCamera);
    setDirectingProfile(familyCamera[0]!);
    setCharacterDialogueEnabled(true);
    setVoiceOverEnabled(config.narrator);
    setAspectRatio("9:16");
    setFamilyDrama(config);
    setCuteKids(null);
    setOfficeDrama(null);
    setQuoteStory(null);
  };
  const buildFamilyDrama = (config: FamilyDramaConfig) => {
    applyFamilyDrama(config);
    setAutoGenerate(true);
  };
  const openFamilyDramaRoom = (config: FamilyDramaConfig) => {
    applyFamilyDrama(config);
    setRoomSeed((prev) => ({ key: (prev?.key ?? 0) + 1, idea: familyDramaRoomSeed(config) }));
    setShowWritersRoom(true);
  };

  // "Chuyện công sở" card → the form: a workplace training drama, the case's
  // cast locked from text, 6–18 clips (long videos are written in parts),
  // dialogue on, the narrator only for the awakening, vertical 9:16.
  const applyOfficeDrama = (config: OfficeDramaConfig) => {
    changeGenre("drama");
    if (isStylizedCharacterRepresentation(characterRepresentation)) setCharacterRepresentation("auto");
    setStoryIdea(officeDramaStoryIdea(config));
    setScriptTreatment("polish");
    setCharacters(officeDramaCast(config).map((member) => ({
      name: member.name,
      role: member.label,
      appearance: member.appearance,
      bodyType: "standard" as const,
      isChild: false,
      images: [],
      makeup: "auto" as const,
    })));
    setSegmentCount(config.shots);
    const officeCamera: DirectingProfileId[] = config.filming === "phone" ? ["everyday_naturalism", "handheld_vlog"] : ["cinematic_drama", "everyday_naturalism"];
    setDirectingProfiles(officeCamera);
    setDirectingProfile(officeCamera[0]!);
    setCharacterDialogueEnabled(true);
    setVoiceOverEnabled(config.narrator);
    setAspectRatio("9:16");
    setOfficeDrama(config);
    setFamilyDrama(null);
    setCuteKids(null);
    setQuoteStory(null);
  };
  const buildOfficeDrama = (config: OfficeDramaConfig) => {
    applyOfficeDrama(config);
    setAutoGenerate(true);
  };
  const openOfficeDramaRoom = (config: OfficeDramaConfig) => {
    applyOfficeDrama(config);
    setRoomSeed((prev) => ({ key: (prev?.key ?? 0) + 1, idea: officeDramaRoomSeed(config) }));
    setShowWritersRoom(true);
  };

  // "Lời xưa – Chuyện nay" card → the form: a short story drama, the cast
  // locked from text, 4–12 clips, dialogue on; the voice-over is on when a
  // narrator or the main character's inner voice speaks the saying; 9:16.
  const applyQuoteStory = (config: QuoteStoryConfig) => {
    changeGenre("drama");
    if (isStylizedCharacterRepresentation(characterRepresentation)) setCharacterRepresentation("auto");
    setStoryIdea(quoteStoryIdea(config));
    setScriptTreatment("polish");
    setCharacters(quoteStoryCast(config).map((member) => ({
      name: member.name,
      role: member.label,
      appearance: member.appearance,
      bodyType: "standard" as const,
      isChild: member.isChild,
      images: [],
      makeup: "auto" as const,
    })));
    setSegmentCount(config.shots);
    const quoteCamera: DirectingProfileId[] = config.filming === "phone" ? ["everyday_naturalism", "handheld_vlog"] : ["cinematic_drama", "everyday_naturalism"];
    setDirectingProfiles(quoteCamera);
    setDirectingProfile(quoteCamera[0]!);
    setCharacterDialogueEnabled(true);
    setVoiceOverEnabled(config.voice !== "elder");
    setAspectRatio("9:16");
    setQuoteStory(config);
    setOfficeDrama(null);
    setFamilyDrama(null);
    setCuteKids(null);
  };
  const buildQuoteStory = (config: QuoteStoryConfig) => {
    applyQuoteStory(config);
    setAutoGenerate(true);
  };
  const openQuoteStoryRoom = (config: QuoteStoryConfig) => {
    applyQuoteStory(config);
    setRoomSeed((prev) => ({ key: (prev?.key ?? 0) + 1, idea: quoteRoomSeed(config) }));
    setShowWritersRoom(true);
  };
  // "Câu chuyện sản phẩm" card → the form: an advertising video with the
  // episode's sub-type, the real product photos as the product reference
  // (natural placement — the link only goes in the post), the cast locked
  // from text (or hands only), 2–8 clips, the platform's aspect ratio.
  const applyProductStory = (config: ProductStoryConfig, photos: UploadedImage[]) => {
    changeGenre("advertising");
    if (isStylizedCharacterRepresentation(characterRepresentation)) setCharacterRepresentation("auto");
    const hands = config.presence === "hands";
    setContentSubtype(productStorySubtype(config.episode));
    setProductPresence(hands ? "hands_only" : "with_characters");
    setProductCategory(config.product.category);
    setProductShotStyle("auto");
    setProducts([{
      name: config.product.name,
      description: config.product.oneLine || config.product.uses.slice(0, 3).join("; "),
      images: photos.slice(0, 4),
      kind: "product",
      placement: "natural",
    }]);
    setProductName(config.product.name);
    setSellingPoints(config.product.uses.slice(0, 5).join("; "));
    setCallToAction(productStoryCta(config));
    if (config.angle) {
      setTargetAudience(config.angle.audience);
      setKeyMessage(`${config.angle.pain} → ${config.angle.result}`);
    }
    setStoryIdea(productStoryIdea(config));
    setScriptTreatment("polish");
    setCharacters(productStoryCast(config).map((member) => ({
      name: member.name,
      role: member.label,
      appearance: member.appearance,
      bodyType: "standard" as const,
      isChild: member.isChild,
      images: [],
      makeup: "auto" as const,
    })));
    setSegmentCount(config.shots);
    const productCamera: DirectingProfileId[] = config.filming === "phone" ? ["creator_ugc"] : ["product_commercial", "premium_commercial"];
    setDirectingProfiles(productCamera);
    setDirectingProfile(productCamera[0]!);
    setCharacterDialogueEnabled(!hands && config.voice !== "narrator");
    setVoiceOverEnabled(hands || config.voice !== "dialogue");
    setAspectRatio(PRODUCT_STORY_PLATFORMS[config.platform]?.aspect ?? "9:16");
    setProductStory(config);
    setQuoteStory(null);
    setOfficeDrama(null);
    setFamilyDrama(null);
    setCuteKids(null);
  };
  const buildProductStory = (config: ProductStoryConfig, photos: UploadedImage[]) => {
    applyProductStory(config, photos);
    setAutoGenerate(true);
  };
  const openProductStoryRoom = (config: ProductStoryConfig, photos: UploadedImage[]) => {
    applyProductStory(config, photos);
    setRoomSeed((prev) => ({ key: (prev?.key ?? 0) + 1, idea: productStoryRoomSeed(config) }));
    setShowWritersRoom(true);
  };
  const buildCuteKids = (config: CuteKidsConfig, kidPhoto: UploadedImage[]) => {
    applyCuteKids(config, kidPhoto);
    setAutoGenerate(true);
  };
  const openCuteKidsRoom = (config: CuteKidsConfig, kidPhoto: UploadedImage[]) => {
    applyCuteKids(config, kidPhoto);
    setRoomSeed((prev) => ({ key: (prev?.key ?? 0) + 1, idea: cuteKidsRoomSeed(config) }));
    setShowWritersRoom(true);
  };

  const canNext = step === 0 ? storyIdea.trim().length > 0 : true;
  // Simple layout: an ad starts in an ad genre; your own idea does not start as a TVC.
  const pickVideoKind = (kind: VideoKind) => {
    ui.setKind(kind);
    if (kind === "ad" && !AD_GENRES.has(genre)) changeGenre("advertising");
    if (kind === "free" && AD_GENRES.has(genre)) changeGenre("drama");
  };
  const showKind = (kind: VideoKind) => !simpleUi || videoKind === kind;

  // ─── Admin Modal (hidden double-click trigger) ───────────────────
  const adminModal = showAdmin && (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={closeAdmin}
    >
      <div
        className="w-full max-w-sm rounded-xl border bg-background p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-lg font-bold">{L("adminTitle")}</h3>

        {!adminUnlocked ? (
          <div className="space-y-3">
            <label className="text-sm text-muted-foreground">{L("adminPwPrompt")}</label>
            <Input
              type="password"
              value={pwInput}
              onChange={(e) => { setPwInput(e.target.value); setPwError(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") checkPassword(); }}
              placeholder={L("adminPwPlaceholder")}
              autoFocus
            />
            {pwError && <p className="text-xs text-destructive">{L("adminPwError")}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={closeAdmin}>{L("adminClose")}</Button>
              <Button size="sm" onClick={checkPassword}>{L("adminUnlock")}</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium">{L("adminProviderLabel")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{L("adminProviderHint")}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => switchProvider("openai")}
                className={`rounded-lg border-2 p-3 text-center text-sm font-medium transition ${
                  provider === "openai"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-muted text-muted-foreground hover:border-primary/40"
                }`}
              >
                OpenAI
                <span className="mt-0.5 block text-[10px] font-normal opacity-70">GPT-4o · DALL-E 3</span>
              </button>
              <button
                onClick={() => switchProvider("gemini")}
                className={`rounded-lg border-2 p-3 text-center text-sm font-medium transition ${
                  provider === "gemini"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-muted text-muted-foreground hover:border-primary/40"
                }`}
              >
                Gemini
                <span className="mt-0.5 block text-[10px] font-normal opacity-70">Nano Banana Pro</span>
              </button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              {L("adminCurrentProvider")}: <strong className="uppercase">{provider}</strong>
            </p>

            <div className="flex justify-end pt-1">
              <Button size="sm" onClick={closeAdmin}>{L("adminClose")}</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Hidden trigger: low-opacity dot, double-click to open admin panel
  const hiddenTrigger = (
    <div
      onDoubleClick={() => setShowAdmin(true)}
      title=""
      className="fixed bottom-2 right-2 z-40 h-4 w-4 cursor-default select-none rounded-full opacity-[0.06] hover:opacity-20"
      style={{ backgroundColor: "currentColor" }}
      aria-hidden="true"
    />
  );

  return (
    <div className="mx-auto max-w-2xl">
      {hiddenTrigger}
      {adminModal}

      {/* Hidden script-model switcher — double-click the title, passcode 2502 */}
      {modelPanelOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModelPanelOpen(false)}
        >
          <div
            className="w-full max-w-sm space-y-3 rounded-lg border bg-background p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {!modelUnlocked ? (
              <>
                <p className="text-sm font-medium">Nhập mã để đổi model API</p>
                <Input
                  type="password"
                  value={modelPw}
                  onChange={(e) => {
                    setModelPw(e.target.value);
                    setModelPwError(false);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && checkModelPassword()}
                  placeholder="••••"
                  autoFocus
                />
                {modelPwError && <p className="text-xs text-destructive">Sai mã.</p>}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setModelPanelOpen(false)}>
                    Đóng
                  </Button>
                  <Button size="sm" onClick={checkModelPassword}>
                    Mở
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-medium">Model viết kịch bản</p>
                <p className="text-xs text-muted-foreground">
                  Chỉ đổi model VIẾT KỊCH BẢN. Ảnh vẫn dùng Gemini (Nano Banana).
                </p>
                <div className="space-y-1.5">
                  {([
                    { v: "openai" as AIProvider, label: "GPT-5.6-sol (mặc định — kịch bản hay nhất)" },
                    { v: "claude" as AIProvider, label: "Claude Opus 4.8 (chất lượng cao nhất)" },
                    { v: "gemini" as AIProvider, label: "Gemini 2.5 Flash (rẻ)" },
                  ]).map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => switchScriptProvider(o.v)}
                      className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                        scriptProvider === o.v
                          ? "border-primary bg-primary/10 font-medium"
                          : "border-input hover:border-primary/50"
                      }`}
                    >
                      {o.label}
                      {scriptProvider === o.v && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Claude cần <code>ANTHROPIC_API_KEY</code> trong Vercel. GPT-4o cần <code>OPENAI_API_KEY</code>.
                </p>
                <div className="flex justify-end">
                  <Button size="sm" onClick={() => setModelPanelOpen(false)}>
                    Xong
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <div className="mb-6 text-center">
        <div className="mb-3 flex justify-center">
          <LangToggle />
        </div>
        <h1
          className="text-3xl font-bold select-none"
          onDoubleClick={() => setModelPanelOpen(true)}
          title=""
        >
          {L("pageTitle")}
        </h1>
        <p className="mt-1 text-muted-foreground">{L("pageSubtitle")}</p>
      </div>


      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{steps[step]}</CardTitle>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {steps.map((s, i) => (
                <span key={s} className="flex items-center gap-1">
                  <span className={i <= step ? "font-bold text-primary" : ""}>{i + 1}</span>
                  {i < steps.length - 1 && <ChevronRight className="h-3 w-3" />}
                </span>
              ))}
            </div>
          </div>
          <Progress value={((step + 1) / steps.length) * 100} />
        </CardHeader>

        <CardContent className="space-y-4">
          {/* ── Step 1: Story ─────────────────────────────────────── */}
          {step === 0 && (
            <>
              {simpleUi ? (
                videoKind ? (
                  <VideoKindBar lang={lang} kind={videoKind} onBack={() => ui.setKind("")} onClassic={() => ui.setSimple(false)} />
                ) : (
                  <VideoKindLauncher lang={lang} onPick={pickVideoKind} onClassic={() => ui.setSimple(false)} />
                )
              ) : (
                <ClassicUiBanner lang={lang} onSimple={() => ui.setSimple(true)} />
              )}
              {showKind("free") && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/[0.06] p-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">
                    📖 {lang === "vi" ? "Phòng biên kịch (từ ảnh sách / ý tưởng)" : "Writers' room (book photos / idea)"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {lang === "vi"
                      ? "Chụp trang sách hoặc dán ý tưởng → AI phân tích, đề xuất phương án, viết kịch bản từng shot 10 giây, tự chấm điểm và cùng bạn chỉnh sửa qua chat."
                      : "Photograph pages or paste an idea → the AI plans, writes 10-second shots, scores them and revises with you in chat."}
                  </p>
                </div>
                <Button size="sm" onClick={() => setShowWritersRoom(true)}>
                  <BookOpen className="h-4 w-4" />
                  {lang === "vi" ? "Mở phòng biên kịch" : "Open"}
                </Button>
              </div>
              )}
              {showWritersRoom && (
                <WritersRoom
                  key={roomSeed ? `seed-${roomSeed.key}` : "room"}
                  lang={lang}
                  provider={scriptProvider}
                  onApply={applyWritersRoom}
                  onClose={() => setShowWritersRoom(false)}
                  seedIdea={roomSeed?.idea}
                />
              )}
              {showKind("kids") && <CuteKidsCard lang={lang} provider={scriptProvider} onBuild={buildCuteKids} onOpenRoom={openCuteKidsRoom} compact={simpleUi} />}
              {showKind("family") && <FamilyDramaCard lang={lang} onBuild={buildFamilyDrama} onOpenRoom={openFamilyDramaRoom} compact={simpleUi} />}
              {showKind("office") && <OfficeDramaCard lang={lang} onBuild={buildOfficeDrama} onOpenRoom={openOfficeDramaRoom} compact={simpleUi} />}
              {showKind("quote") && <QuoteStoryCard lang={lang} onBuild={buildQuoteStory} onOpenRoom={openQuoteStoryRoom} compact={simpleUi} />}
              {showKind("product") && <ProductStoryCard lang={lang} onBuild={buildProductStory} onOpenRoom={openProductStoryRoom} compact={simpleUi} />}
              {(!simpleUi || (videoKind === "free" && topicCats.length > 0)) && (
              <div className="space-y-2 rounded-lg border border-dashed border-primary/40 bg-primary/[0.03] p-3">
                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                  <BookOpen className="h-4 w-4" />
                  {lang === "vi" ? "Kho chủ đề (thần số học / sức khoẻ)" : "Topic library"}
                </div>
                {topicCats.length > 0 ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {lang === "vi"
                        ? "Chọn loại nội dung → chọn chủ đề. Nội dung sẽ đổ vào ô ý tưởng bên dưới để AI dựng kịch bản (bạn vẫn sửa được)."
                        : "Pick a category → a topic. Its content fills the idea below; you can still edit it."}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Select
                        value={topicType}
                        onChange={(e) => {
                          setTopicType(e.target.value);
                          setTopicItemId("");
                        }}
                        options={[
                          { value: "", label: lang === "vi" ? "— Loại nội dung —" : "— Category —" },
                          ...topicCats.map((c) => ({ value: c.key, label: c.label })),
                        ]}
                      />
                      <Select
                        value={topicItemId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setTopicItemId(id);
                          const cat = topicCats.find((c) => c.key === topicType);
                          const item = cat?.items.find((it) => it.id === id);
                          if (item) setStoryIdea(item.content);
                          // Numerology topics → drive the dedicated 5-beat
                          // Hook→Insight→CTA framework automatically.
                          if (cat && /thần số|than so|numerolog/i.test(`${cat.label} ${cat.key}`)) {
                            setVideoGoal("numerology");
                          }
                        }}
                        options={[
                          { value: "", label: lang === "vi" ? "— Chọn chủ đề —" : "— Choose topic —" },
                          ...(topicCats.find((c) => c.key === topicType)?.items.map((it) => ({
                            value: it.id,
                            label: it.label,
                          })) ?? []),
                        ]}
                      />
                    </div>
                  </>
                ) : topicError ? (
                  <p className="text-xs text-muted-foreground" title={topicError}>
                    {lang === "vi"
                      ? "Kho chủ đề hiện chưa kết nối được — bạn vẫn gõ ý tưởng bên dưới như bình thường."
                      : "The topic library is not connected right now — you can still type your idea below."}
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {lang === "vi" ? "Đang tải kho chủ đề..." : "Loading topics..."}
                  </p>
                )}
              </div>
              )}
              {(!simpleUi || videoKind === "ad" || videoKind === "free") && (<>
              <div className="space-y-2">
                <label className="text-sm font-medium">{L("storyIdea")}</label>
                {productStory && isAdGenre && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-orange-400/50 bg-orange-500/[0.06] px-3 py-1.5 text-xs">
                    <span>
                      🛒 {lang === "vi"
                        ? `Chế độ Câu chuyện sản phẩm: ${productStory.product.name} · ${PRODUCT_STORY_EPISODES[productStory.episode]?.vi ?? ""}${productStory.angle ? ` · ${productStory.angle.title}` : ""} · ${productStory.shots} shot (${productStory.shots * 10} giây) — chỉ nói công dụng đã duyệt, không chữ trên hình, link chỉ trong bài đăng, nhãn AI khi đăng.`
                        : `Product story mode: ${productStory.product.name}, ${productStory.shots} clips.`}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setProductStory(null)}>
                      {lang === "vi" ? "Tắt" : "Off"}
                    </Button>
                  </div>
                )}
                {quoteStory && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-violet-400/50 bg-violet-500/[0.06] px-3 py-1.5 text-xs">
                    <span>
                      📜 {lang === "vi"
                        ? `Chế độ Lời xưa – Chuyện nay${quoteStory.quote ? `: “${quoteStory.quote.text}” — ${quoteStory.quote.verification === "misattributed" ? `thường bị gán cho ${quoteStory.quote.author}` : quoteStory.quote.author || quoteStory.quote.source}` : ""} · ${quoteStory.shots} shot (${quoteStory.shots * 10} giây) — câu nói đọc nguyên văn, không chữ trên hình, nhãn AI khi đăng.`
                        : `Saying story mode${quoteStory.quote ? `: ${quoteStory.quote.text}` : ""}, ${quoteStory.shots} clips.`}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setQuoteStory(null)}>
                      {lang === "vi" ? "Tắt" : "Off"}
                    </Button>
                  </div>
                )}
                {officeDrama && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sky-400/50 bg-sky-500/[0.06] px-3 py-1.5 text-xs">
                    <span>
                      💼 {lang === "vi"
                        ? `Chế độ Chuyện công sở${officeDrama.lesson ? `: 📚 ${officeDrama.lesson.title} (${AUDIENCE_LABEL[officeDrama.lesson.audience].vi})` : ""} · ${officeDrama.shots} shot (${Math.floor((officeDrama.shots * 10) / 60)} phút${(officeDrama.shots * 10) % 60 ? ` ${(officeDrama.shots * 10) % 60} giây` : ""}) — hook → cao trào → bài học → tỉnh thức, nhãn AI khi đăng.`
                        : `Workplace drama mode${officeDrama.lesson ? `: ${officeDrama.lesson.title}` : ""}, ${officeDrama.shots} clips.`}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setOfficeDrama(null)}>
                      {lang === "vi" ? "Tắt" : "Off"}
                    </Button>
                  </div>
                )}
                {familyDrama && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-400/50 bg-amber-500/[0.06] px-3 py-1.5 text-xs">
                    <span>
                      🏠 {lang === "vi"
                        ? `Chế độ Chuyện nhà: ${RELATION_LABEL[familyDrama.relation].vi}${familyDrama.lesson ? ` · 📚 ${familyDrama.lesson.title}` : ""} · ${familyDrama.shots} shot (${Math.floor((familyDrama.shots * 10) / 60)} phút${(familyDrama.shots * 10) % 60 ? ` ${(familyDrama.shots * 10) % 60} giây` : ""}) — hook → cao trào → bài học → tỉnh thức, nhãn AI khi đăng.`
                        : `Family drama mode: ${RELATION_LABEL[familyDrama.relation].en}, ${familyDrama.shots} clips.`}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setFamilyDrama(null)}>
                      {lang === "vi" ? "Tắt" : "Off"}
                    </Button>
                  </div>
                )}
                {cuteKids && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-pink-400/50 bg-pink-500/[0.06] px-3 py-1.5 text-xs">
                    <span>
                      🧒 {lang === "vi"
                        ? `Chế độ Bé cưng viral: ${familyCast(cuteKids)[0]?.name} (${AGE_LABEL[cuteKids.kidAge].vi}), quay ${cuteKids.filming === "phone" ? "điện thoại gia đình" : "điện ảnh"}, giọng ${cuteKids.dialect === "north" ? "Bắc" : "Nam"}${cuteKids.goal === "teach" ? ` · 🎓 Dạy con${cuteKids.lesson ? `: ${cuteKids.lesson.title}` : ""}${cuteKids.abFormat ? " (2 cách xử lý)" : ""}` : ""} — lời thoại đúng tuổi, an toàn trẻ em, nhãn AI khi đăng.`
                        : `Cute kids mode: ${familyCast(cuteKids)[0]?.name} (${AGE_LABEL[cuteKids.kidAge].en}), ${cuteKids.filming} filming.`}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => setCuteKids(null)}>
                      {lang === "vi" ? "Tắt" : "Off"}
                    </Button>
                  </div>
                )}
                <Textarea
                  value={storyIdea}
                  onChange={(e) => setStoryIdea(e.target.value)}
                  placeholder={L("storyIdeaPlaceholder")}
                  rows={4}
                  className="resize-none"
                />
                <AdvancedOptions simple={simpleUi} lang={lang} title={lang === "vi" ? "Cách viết kịch bản, lời nói, tỉ lệ thumbnail" : "Script handling, speech, thumbnail"}>
                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      {L("scriptTreatment")}
                    </label>
                    <Select
                      value={scriptTreatment}
                      onChange={(e) => setScriptTreatment(e.target.value as "preserve" | "polish")}
                      options={[
                        {
                          value: "polish",
                          label: lang === "vi"
                            ? voiceOverEnabled && characterDialogueEnabled
                              ? "Biên tập hook + lời dẫn + thoại"
                              : voiceOverEnabled
                                ? "Biên tập hook + lời dẫn"
                                : characterDialogueEnabled
                                  ? "Biên tập hook + thoại"
                                  : "Biên tập hook + hành động hình ảnh"
                            : voiceOverEnabled && characterDialogueEnabled
                              ? "Polish hook + narration + dialogue"
                              : voiceOverEnabled
                                ? "Polish hook + narration"
                                : characterDialogueEnabled
                                  ? "Polish hook + dialogue"
                                  : "Polish hook + visual action",
                        },
                        {
                          value: "preserve",
                          label: lang === "vi"
                            ? "Giữ nguyên từng lời thoại"
                            : "Preserve every line",
                        },
                      ]}
                    />
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {lang === "vi"
                        ? "Giữ nguyên cốt truyện, nhân vật, đạo cụ và thông điệp; chỉ nâng hook, hành động và đúng các kênh lời nói bạn bật bên dưới."
                        : "Preserves plot, cast, props and meaning while improving the hook, action and only the speech channels enabled below."}
                    </p>
                    <div className="mt-2 space-y-2 rounded-md border bg-background p-3">
                      <div className="text-xs font-semibold">
                        {lang === "vi" ? "Hình thức lời nói" : "Speech format"}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-start gap-2 rounded-md border p-2.5">
                          <input
                            type="checkbox"
                            checked={voiceOverEnabled}
                            onChange={(e) => setVoiceOverEnabled(e.target.checked)}
                            className="mt-0.5 h-4 w-4 shrink-0"
                          />
                          <span>
                            <span className="block text-xs font-medium">
                              {lang === "vi" ? "Giọng dẫn (đọc ngoài hình)" : "Narrator / Voice-over"}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-muted-foreground">
                              {lang === "vi" ? "Giọng kể ngoài hình, không lip-sync." : "Off-screen narration without lip-sync."}
                            </span>
                          </span>
                        </label>
                        <label className="flex cursor-pointer items-start gap-2 rounded-md border p-2.5">
                          <input
                            type="checkbox"
                            checked={characterDialogueEnabled}
                            onChange={(e) => setCharacterDialogueEnabled(e.target.checked)}
                            className="mt-0.5 h-4 w-4 shrink-0"
                          />
                          <span>
                            <span className="block text-xs font-medium">
                              {lang === "vi" ? "Lời thoại nhân vật" : "Character dialogue"}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-muted-foreground">
                              {lang === "vi" ? "Nhân vật nói theo lượt và lip-sync." : "Turn-taking character speech with lip-sync."}
                            </span>
                          </span>
                        </label>
                      </div>

                      <label className="flex cursor-pointer items-start gap-2 rounded-md border border-dashed p-2.5">
                        <input
                          type="checkbox"
                          checked={anonymousNarration}
                          onChange={(e) => setAnonymousNarration(e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0"
                        />
                        <span>
                          <span className="block text-xs font-medium">
                            {lang === "vi" ? "Không dùng tên riêng" : "No personal given names"}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted-foreground">
                            {lang === "vi"
                              ? "Dùng nhãn vai trò ổn định; lựa chọn này độc lập với người que, người thật và hình thức lời nói."
                              : "Use stable role labels; independent from visual style and speech format."}
                          </span>
                        </span>
                      </label>

                      {voiceOverEnabled && (
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">
                            {lang === "vi" ? "Phong cách giọng dẫn" : "Narrator voice style"}
                          </label>
                          <Select
                            value={narratorVoiceSel}
                            onChange={(e) => setNarratorVoiceSel(e.target.value)}
                            options={filteredNarratorOptions}
                          />
                          {narratorVoiceSel === CUSTOM && (
                            <Input
                              value={narratorVoiceCustom}
                              onChange={(e) => setNarratorVoiceCustom(e.target.value)}
                              placeholder={lang === "vi" ? "Mô tả cao độ tương đối, tốc độ, nhấn và khoảng nghỉ" : "Describe relative pitch, pace, emphasis and pauses"}
                            />
                          )}
                          <details className="rounded-md border border-dashed p-2.5">
                            <summary className="cursor-pointer text-xs font-medium">
                              {lang === "vi" ? "Thiết lập giọng nâng cao" : "Advanced voice performance"}
                            </summary>
                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                              <Select value={voiceRole} onChange={(e) => setVoiceRole(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Vai trò: Tự động" : "Role: Auto" },
                                { value: "narrator", label: "Narrator" },
                                { value: "presenter", label: "Presenter" },
                                { value: "expert", label: lang === "vi" ? "Chuyên gia" : "Expert" },
                                { value: "commentator", label: lang === "vi" ? "Bình luận viên" : "Commentator" },
                              ]} />
                              <Select value={voicePitch} onChange={(e) => setVoicePitch(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Quãng giọng: Tự động" : "Relative pitch: Auto" },
                                { value: "low", label: lang === "vi" ? "Thấp" : "Low" },
                                { value: "mid", label: lang === "vi" ? "Trung" : "Mid" },
                                { value: "high", label: lang === "vi" ? "Cao" : "High" },
                              ]} />
                              <Select value={voicePace} onChange={(e) => setVoicePace(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Tốc độ: Tự động" : "Pace: Auto" },
                                { value: "slow", label: lang === "vi" ? "Chậm" : "Slow" },
                                { value: "medium", label: lang === "vi" ? "Vừa" : "Medium" },
                                { value: "fast", label: lang === "vi" ? "Nhanh" : "Fast" },
                              ]} />
                              <Input type="number" min={70} max={220} value={voiceWpm} onChange={(e) => setVoiceWpm(e.target.value)} placeholder={lang === "vi" ? "WPM mục tiêu (70–220)" : "Target WPM (70–220)"} />
                              <Select value={voiceEnergy} onChange={(e) => setVoiceEnergy(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Năng lượng: Tự động" : "Energy: Auto" },
                                { value: "restrained", label: lang === "vi" ? "Kiềm chế" : "Restrained" },
                                { value: "balanced", label: lang === "vi" ? "Cân bằng" : "Balanced" },
                                { value: "energetic", label: lang === "vi" ? "Năng động" : "Energetic" },
                                { value: "explosive", label: lang === "vi" ? "Bùng nổ" : "Explosive" },
                              ]} />
                              <Select value={voiceVariation} onChange={(e) => setVoiceVariation(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Biến thiên: Tự động" : "Variation: Auto" },
                                { value: "steady", label: lang === "vi" ? "Đều" : "Steady" },
                                { value: "natural", label: lang === "vi" ? "Tự nhiên" : "Natural" },
                                { value: "expressive", label: lang === "vi" ? "Giàu cảm xúc" : "Expressive" },
                              ]} />
                              <Select value={voiceArticulation} onChange={(e) => setVoiceArticulation(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Phát âm: Tự động" : "Articulation: Auto" },
                                { value: "soft", label: lang === "vi" ? "Mềm mại" : "Soft" },
                                { value: "clear", label: lang === "vi" ? "Rõ chữ" : "Clear" },
                                { value: "crisp", label: lang === "vi" ? "Sắc gọn" : "Crisp" },
                                { value: "conversational", label: lang === "vi" ? "Khẩu ngữ" : "Conversational" },
                              ]} />
                              <Select value={voicePauseStyle} onChange={(e) => setVoicePauseStyle(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Nhịp nghỉ: Tự động" : "Pauses: Auto" },
                                { value: "short", label: lang === "vi" ? "Ngắn" : "Short" },
                                { value: "natural", label: lang === "vi" ? "Tự nhiên" : "Natural" },
                                { value: "dramatic", label: lang === "vi" ? "Kịch tính" : "Dramatic" },
                              ]} />
                              <Select value={voiceEmphasis} onChange={(e) => setVoiceEmphasis(e.target.value)} options={[
                                { value: "auto", label: lang === "vi" ? "Nhấn: Tự động" : "Emphasis: Auto" },
                                { value: "benefit", label: lang === "vi" ? "Lợi ích" : "Benefit" },
                                { value: "keywords", label: lang === "vi" ? "Từ khóa" : "Keywords" },
                                { value: "emotion", label: lang === "vi" ? "Cảm xúc" : "Emotion" },
                                { value: "action", label: lang === "vi" ? "Hành động" : "Action" },
                                { value: "cta", label: "CTA" },
                              ]} />
                            </div>
                            <Textarea className="mt-2" rows={2} value={pronunciationGuide} onChange={(e) => setPronunciationGuide(e.target.value)} placeholder={lang === "vi" ? "Từ điển phát âm: thương hiệu, sản phẩm, thuật ngữ, tên người/địa danh…" : "Pronunciation guide: brands, products, terms, people and places…"} />
                          </details>
                        </div>
                      )}

                      {!voiceOverEnabled && !characterDialogueEnabled && (
                        <div className="space-y-2 rounded-md bg-muted/40 p-2.5">
                          <div className="text-xs font-medium">
                            {lang === "vi" ? "Âm thanh cho video không lời" : "Audio for a wordless video"}
                          </div>
                          <div className="grid gap-2 sm:grid-cols-3">
                            {[
                              ["music", musicEnabled, setMusicEnabled, lang === "vi" ? "Nhạc" : "Music"],
                              ["ambience", ambienceEnabled, setAmbienceEnabled, "Ambience"],
                              ["foley", foleyEnabled, setFoleyEnabled, "Foley"],
                            ].map(([id, checked, setter, label]) => (
                              <label key={String(id)} className="flex cursor-pointer items-center gap-2 text-xs">
                                <input
                                  type="checkbox"
                                  checked={Boolean(checked)}
                                  onChange={(e) => (setter as React.Dispatch<React.SetStateAction<boolean>>)(e.target.checked)}
                                  className="h-4 w-4"
                                />
                                {String(label)}
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      {L("thumbnailAspect")}
                    </label>
                    <Select
                      value={thumbnailAspectRatio}
                      onChange={(e) => setThumbnailAspectRatio(e.target.value as "16:9" | "9:16")}
                      options={[
                        { value: "16:9", label: "16:9 — YouTube / ngang" },
                        { value: "9:16", label: "9:16 — Reels / dọc" },
                      ]}
                    />
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {lang === "vi"
                        ? "Chỉ áp dụng cho thumbnail; không đổi tỉ lệ video hoặc storyboard."
                        : "Applies only to the thumbnail; video and storyboard formats stay unchanged."}
                    </p>
                  </div>
                </div>
                </AdvancedOptions>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{L("genre")}</label>
                  <Select value={genre} onChange={(e) => changeGenre(e.target.value)} options={GENRE_OPTIONS[lang]} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{L("setting")}</label>
                  <Select
                    value={settingSel}
                    onChange={(e) => setSettingSel(e.target.value)}
                    options={SETTING_OPTIONS[lang]}
                    placeholder={L("settingPlaceholder")}
                  />
                  {settingSel === CUSTOM && (
                    <Input value={settingCustom} onChange={(e) => setSettingCustom(e.target.value)} placeholder={L("settingCustomPlaceholder")} />
                  )}
                </div>
              </div>
              <AdvancedOptions simple={simpleUi} lang={lang} title={lang === "vi" ? "🎨 Màu phim" : "🎨 Colour look"}>
              {/* Màu / Look phim — tông màu áp cho cả video (trục riêng với chất liệu + cách quay). */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "🎨 Màu / Look phim" : "🎨 Colour / film look"}
                </label>
                <Select
                  value={colorLook}
                  onChange={(e) => setColorLook(e.target.value as ColorLookId)}
                  options={colorLookSelectOptions}
                />
                {colorLook === "custom" && (
                  <Input
                    value={colorLookCustom}
                    onChange={(e) => setColorLookCustom(e.target.value)}
                    placeholder={lang === "vi" ? "VD: đen trắng, xước phim, tia flicker ngang kiểu cổ..." : "e.g. black & white, film scratches, horizontal flicker..."}
                  />
                )}
                {selectedColorLookDesc && (
                  <p className="text-xs font-medium text-foreground">{selectedColorLookDesc}</p>
                )}
              </div>
              {/* Số khung mỗi cảnh — mặc định 1 khung (tắt 2 frame). Trục toàn dự án.
                  ẨN theo yêu cầu user (SHOW_FRAME_MODE_CONTROLS=false): khoá 1 keyframe,
                  không xoá — bật lại khi cần. */}
              {SHOW_FRAME_MODE_CONTROLS && (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "🎞️ Số khung mỗi cảnh (keyframe)" : "🎞️ Keyframes per shot"}
                </label>
                <Select
                  value={frameModeDefault}
                  onChange={(e) => setFrameModeDefault(e.target.value as "single" | "auto" | "double")}
                  options={
                    lang === "vi"
                      ? [
                          { value: "single", label: "1 khung / 1 keyframe (mặc định — khuyên dùng)" },
                          { value: "auto", label: "Tự động theo thể loại (có thể ra 2 khung)" },
                          { value: "double", label: "2 khung: đầu + cuối (tất cả cảnh)" },
                        ]
                      : [
                          { value: "single", label: "1 keyframe (default — recommended)" },
                          { value: "auto", label: "Auto by genre (may produce 2)" },
                          { value: "double", label: "2 keyframes: start + end (all shots)" },
                        ]
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Mặc định 1 khung cho mọi cảnh — TẮT chế độ 2 frame (start→end) vốn dễ méo mặt và phá lip-sync khi nhân vật đang nói. Vẫn có thể ép 2 khung cho từng cảnh riêng ở danh sách cảnh bên dưới."
                    : "Defaults to one keyframe per shot — two-frame (start→end) is OFF because it can morph the face and break lip-sync while a character speaks. You can still force 2 frames on an individual shot in the shot list below."}
                </p>
              </div>
              )}
              </AdvancedOptions>
              {productShootActive && (
                <ProductShootPanel
                  lang={lang}
                  presence={productPresence}
                  onPresence={setProductPresence}
                  category={productCategory}
                  onCategory={setProductCategory}
                  style={productShotStyle}
                  onStyle={setProductShotStyle}
                  notes={productStyleNotes}
                  onNotes={setProductStyleNotes}
                  detectedCategory={detectProductCategory(
                    storyIdea,
                    prodName,
                    ...products.map((product) => product.name),
                    productIR?.product_name,
                    productIR?.detected_category,
                  )}
                />
              )}
              {genre === "advertising" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    {lang === "vi" ? "Kiểu nội dung quảng cáo" : "Advertising content type"}
                  </label>
                  <Select
                    value={contentSubtype}
                    onChange={(e) => setContentSubtype(e.target.value)}
                    placeholder={lang === "vi" ? "Tự động theo mục tiêu" : "Auto by objective"}
                    options={(activeGenreProfile.content_subtypes ?? []).map((value) => ({
                      value,
                      label: ADVERTISING_SUBTYPE_LABELS[value]?.[lang] ?? value,
                    }))}
                  />
                </div>
              )}
              <AdvancedOptions simple={simpleUi} lang={lang} title={lang === "vi" ? "🎥 Phong cách quay và lời thoại" : "🎥 Camera and dialogue style"}>
              <div className="space-y-2 rounded-lg border p-3">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "Phong cách quay và camera" : "Camera and directing style"}
                </label>
                <CameraProfileChecklist
                  options={filteredDirectingOptions}
                  selected={directingProfiles}
                  lang={lang}
                  onChange={(profiles) => {
                    setDirectingProfiles(profiles);
                    setDirectingProfile(profiles[0] ?? "auto");
                  }}
                />
                <Input
                  value={cameraProfileCustom}
                  onChange={(e) => setCameraProfileCustom(e.target.value)}
                  placeholder={lang === "vi" ? "Mô tả camera bổ sung (tuỳ chọn)" : "Additional camera direction (optional)"}
                />
                <p className="text-xs text-muted-foreground">
                  {peopleFreeShoot
                    ? lang === "vi"
                      ? "Đang quay không có người: camera đi theo phong cách quay sản phẩm đã chọn ở trên; mô tả camera bổ sung (nếu có) được ưu tiên đầu tiên."
                      : "People-free shoot: the camera follows the product shot style above; your extra camera note (if any) comes first."
                    : lang === "vi"
                      ? "Kiểu quay đã tick là BẮT BUỘC: mọi cảnh và mọi nhịp phải dùng đúng kiểu này (tick nhiều kiểu thì mỗi cảnh dùng một kiểu phù hợp nhất trong số đã tick). Để \"Tự động\" nếu muốn AI tự chọn."
                      : "Ticked camera grammars are MANDATORY: every scene and beat uses them (with several ticked, each scene uses the best-fitting one). Leave Auto to let AI choose."}
                </p>
              </div>
              {characterDialogueEnabled && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">{L("tone")}</label>
                  <Select
                    value={toneSel}
                    onChange={(e) => setToneSel(e.target.value)}
                    options={filteredToneOptions}
                    placeholder={L("tonePlaceholder")}
                  />
                  {toneSel && toneSel !== CUSTOM && TONE_DESC[toneSel] && (
                    <p className="text-xs font-medium text-foreground">{TONE_DESC[toneSel][lang]}</p>
                  )}
                  {toneSel === CUSTOM && (
                    <Input value={toneCustom} onChange={(e) => setToneCustom(e.target.value)} placeholder={L("toneCustomPlaceholder")} />
                  )}
                  <p className="text-xs text-muted-foreground">
                    {lang === "vi"
                      ? "Điều khiển cách viết câu, nhịp đối đáp, mức trực tiếp, điểm nhấn và khoảng nghỉ; không thay đổi danh tính giọng của từng nhân vật."
                      : "Controls sentence craft, turn rhythm, directness, emphasis and pauses without replacing each character's locked voice identity."}
                  </p>
                </div>
              )}
              </AdvancedOptions>

              {/* Brief — topic (numerology/health) vs product (ad) vs story */}
              {TOPIC_GENRES.has(genre) ? (
                <div className="space-y-2 rounded-lg border border-dashed border-primary/40 bg-primary/[0.03] p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary">
                    <BookOpen className="h-4 w-4" />
                    {genre === "numerology"
                      ? (lang === "vi" ? "Nội dung Thần số học" : "Numerology content")
                      : genre === "health"
                        ? (lang === "vi" ? "Nội dung Sức khoẻ" : "Health content")
                        : genre === "psychology"
                          ? (lang === "vi" ? "Nội dung Tâm lý" : "Psychology content")
                          : (lang === "vi" ? "Đạo lý / Ngụ ngôn / Đạo làm người" : "Life wisdom / Parable")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {genre === "life_wisdom"
                      ? lang === "vi"
                        ? "Dán một câu ngụ ngôn, câu dạy đạo lý hoặc ý nghĩa muốn truyền tải. Hệ thống giữ nguyên tinh thần câu gốc và dựng theo: tình huống → lựa chọn → hệ quả → nhận ra → nguyên tắc → câu hỏi suy ngẫm."
                        : "Paste a proverb, parable or lesson. The system preserves its meaning and builds: situation → choice → consequence → realisation → principle → reflective question."
                      : genre === "psychology"
                        ? lang === "vi"
                          ? "Nhập một hành vi, cảm xúc hoặc tình huống tâm lý cụ thể. Hệ thống mô tả trải nghiệm quan sát được, giải thích dễ hiểu, không tự chẩn đoán hay gắn nhãn con người."
                          : "Enter a concrete behaviour, feeling or psychological situation. The system uses observable experience and plain explanation without diagnosing or labelling a person."
                        : lang === "vi"
                          ? 'Có thể chọn nội dung từ "Kho chủ đề" hoặc nhập trực tiếp vào ô ý tưởng. Mỗi thể loại chỉ kích hoạt đúng bộ luật chuyên ngành của nó.'
                          : "Choose from the Topic Library or type directly. Each topic activates only its own specialist rules."}
                  </p>
                  {genre === "numerology" && (
                    <p className="rounded-md bg-primary/5 p-2 text-xs text-muted-foreground">
                      {lang === "vi"
                        ? '💡 Chỉ cần gõ ngắn gọn, ghép 2-3 chỉ số tuỳ ý: "Hành trình của cô gái có Số Chủ Đạo 1, Sứ Mệnh 5" / "chàng trai Nội Tâm 7, Sứ Mệnh 9"… App tự nhận diện hồ sơ năng lượng từng số. Không cần mô tả thêm.'
                        : '💡 Type a short line combining any 2-3 indices: "Journey of a girl with Life Path 1, Mission 5" / "a guy with Soul Urge 7, Mission 9"… The app detects the number profiles automatically.'}
                    </p>
                  )}
                  {genre === "numerology" && (
                    <div className="space-y-2 pt-1">
                      <label className="text-xs font-medium">
                        {lang === "vi" ? "Phong cách kịch bản" : "Script style"}
                      </label>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {(
                          [
                            {
                              v: "balanced",
                              t: lang === "vi" ? "Kết hợp" : "Balanced",
                              d: lang === "vi" ? "Cảm hứng + phân tích sắc bén" : "Inspiring + sharp analysis",
                            },
                            {
                              v: "inspirational",
                              t: lang === "vi" ? "Truyền cảm hứng" : "Inspirational",
                              d: lang === "vi" ? "Điện ảnh, cảm xúc, nâng đỡ" : "Cinematic, emotional, uplifting",
                            },
                            {
                              v: "analytical",
                              t: lang === "vi" ? "Phân tích sắc bén" : "Sharp analysis",
                              d: lang === "vi" ? "Đọc vị hành vi, ví dụ thực tế" : "Behavioral, real examples",
                            },
                          ] as const
                        ).map((o) => (
                          <button
                            key={o.v}
                            type="button"
                            onClick={() => switchNumerologyStyle(o.v)}
                            className={`rounded-lg border p-2 text-left transition ${
                              numerologyStyle === o.v
                                ? "border-primary bg-primary/10"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-medium">{o.t}</span>
                              {numerologyStyle === o.v && <Check className="h-3.5 w-3.5 text-primary" />}
                            </div>
                            <span className="mt-0.5 block text-[11px] leading-tight text-muted-foreground">{o.d}</span>
                          </button>
                        ))}
                      </div>
                      <label className="pt-1 text-xs font-medium">
                        {lang === "vi" ? "Kiểu hook mở đầu" : "Hook mode"}
                      </label>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(
                          [
                            {
                              v: "situation",
                              t: lang === "vi" ? "Tình huống đời thực (khuyên dùng)" : "Real-life situation (recommended)",
                              d: lang === "vi"
                                ? "Mở bằng cảnh gây sốc/đồng cảm, KHÔNG nhắc số — con số chỉ xuất hiện ở nhịp giải mã. Hút cả người chưa biết thần số học."
                                : "Open on a shocking/relatable scene with NO numbers — the number appears only at the reveal beat. Reaches cold viewers.",
                            },
                            {
                              v: "number_callout",
                              t: lang === "vi" ? "Gọi thẳng con số" : "Number call-out",
                              d: lang === "vi"
                                ? "Mở bằng \"Nếu bạn là Số X…\" — dành cho video retarget người đã biết số của mình."
                                : "Open with \"If you're Number X…\" — for retargeting followers who know their numbers.",
                            },
                          ] as const
                        ).map((o) => (
                          <button
                            key={o.v}
                            type="button"
                            onClick={() => setNumerologyHookMode(o.v)}
                            className={`rounded-lg border p-2 text-left transition ${
                              numerologyHookMode === o.v
                                ? "border-primary bg-primary/10"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-medium">{o.t}</span>
                              {numerologyHookMode === o.v && <Check className="h-3.5 w-3.5 text-primary" />}
                            </div>
                            <span className="mt-0.5 block text-[11px] leading-tight text-muted-foreground">{o.d}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : DEMO_GENRES.has(genre) ? (
                <div className="space-y-2 rounded-lg border border-dashed border-primary/40 bg-primary/[0.03] p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary">
                    <BookOpen className="h-4 w-4" />
                    {genre === "cooking"
                      ? (lang === "vi" ? "Nội dung Món ăn" : "Food content")
                      : (lang === "vi" ? "Nội dung Thể hình" : "Fitness content")}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {genre === "cooking"
                      ? (lang === "vi"
                          ? "Nhập tên món ở trên, sau đó sang bước Sản phẩm để dán toàn bộ công thức hoặc tải ảnh trang sách. AI sẽ đọc định lượng thành Recipe IR để bạn duyệt trước khi dựng: Hook thành phẩm 3-5s → mise en place → các biến đổi chính → plating/payoff."
                          : "Enter the dish name, then use the Product step to paste the full recipe or upload cookbook pages. AI extracts a reviewable Recipe IR before directing: 3-5s finished-dish Hook → mise en place → key transformations → plating/payoff.")
                      : (lang === "vi"
                          ? 'Gõ MỤC TIÊU/BÀI TẬP vào ô ý tưởng ở trên (vd "giảm mỡ bụng", "3 động tác cho mông"). AI dựng theo: Mục tiêu/lỗi sai → Động tác đúng → Kết quả → Lưu tập theo. Đúng form, an toàn.'
                          : 'Type the GOAL/workout in the idea box above (e.g. "lose belly fat"). The AI builds: goal/mistake → correct moves → result → save. Correct form, safe.')}
                  </p>
                </div>
              ) : isAdGenre ? (
                <div className="space-y-3 rounded-lg border border-dashed p-4">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{L("productBriefTitle")}</p>
                      <p className="text-xs text-muted-foreground">{L("productBriefHint")}</p>
                    </div>
                  </div>
                  {isAffiliateMode && (
                    <div className="space-y-3 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3">
                      <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                        {lang === "vi" ? "Affiliate AI — ảnh sản phẩm là nguồn hình chính" : "Affiliate AI — product images are the visual authority"}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">{lang === "vi" ? "Thời lượng chính xác" : "Exact duration"}</label>
                          <Select
                            value={String(affiliateDuration)}
                            onChange={(e) => setAffiliateDuration(Number(e.target.value) as 15 | 20 | 30)}
                            options={[{ value: "15", label: "15s (10s + 5s)" }, { value: "20", label: "20s (10s + 10s)" }, { value: "30", label: "30s (10s + 10s + 10s)" }]}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">{lang === "vi" ? "Cách thể hiện" : "Treatment"}</label>
                          <Select
                            value={affiliateVideoStyle}
                            onChange={(e) => setAffiliateVideoStyle(e.target.value as AffiliateVideoStyle)}
                            options={[
                              { value: "problem_solution", label: lang === "vi" ? "Vấn đề → giải pháp" : "Problem → solution" },
                              { value: "hands_on_demo", label: lang === "vi" ? "Thao tác thực tế" : "Hands-on demo" },
                              { value: "ugc", label: "UGC" },
                              { value: "before_after", label: lang === "vi" ? "Trước / sau" : "Before / after" },
                              { value: "expert", label: lang === "vi" ? "Chuyên gia" : "Expert" },
                              { value: "lifestyle", label: "Lifestyle" },
                              { value: "fast_promo", label: lang === "vi" ? "Khuyến mãi nhanh" : "Fast promo" },
                            ]}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {lang === "vi"
                          ? "Cấu trúc khóa: bất lợi 0–3s → sản phẩm xuất hiện trước giây 5 → thao tác thật → kết quả nhìn thấy → lợi ích đã duyệt → CTA."
                          : "Locked arc: problem 0–3s → product by second 5 → real operation → visible proof → approved benefit → CTA."}
                      </p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{L("productName")}</label>
                    <Input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder={L("productNamePlaceholder")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{L("sellingPoints")}</label>
                    <Textarea
                      value={sellingPoints}
                      onChange={(e) => setSellingPoints(e.target.value)}
                      placeholder={L("sellingPointsPlaceholder")}
                      rows={2}
                      className="resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{L("targetAudience")}</label>
                      <Input value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} placeholder={L("targetAudiencePlaceholder")} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{L("callToAction")}</label>
                      <Input value={callToAction} onChange={(e) => setCallToAction(e.target.value)} placeholder={L("callToActionPlaceholder")} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{L("keyMessage")}</label>
                    <Input value={keyMessage} onChange={(e) => setKeyMessage(e.target.value)} placeholder={L("keyMessagePlaceholder")} />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-lg border border-dashed p-4">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{L("storyBriefTitle")}</p>
                      <p className="text-xs text-muted-foreground">{L("storyBriefHint")}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{L("mainCharacter")}</label>
                    <Input value={mainCharacter} onChange={(e) => setMainCharacter(e.target.value)} placeholder={L("mainCharacterPlaceholder")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{L("centralConflict")}</label>
                    <Textarea
                      value={centralConflict}
                      onChange={(e) => setCentralConflict(e.target.value)}
                      placeholder={L("centralConflictPlaceholder")}
                      rows={2}
                      className="resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{L("themeMessage")}</label>
                      <Input value={keyMessage} onChange={(e) => setKeyMessage(e.target.value)} placeholder={L("themeMessagePlaceholder")} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{L("audienceLabel")}</label>
                      <Input value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} placeholder={L("audiencePlaceholder")} />
                    </div>
                  </div>
                </div>
              )}
              </>)}
            </>
          )}

          {/* ── Step 2: Characters ────────────────────────────────── */}
          {step === 1 && (
            <>
              {cookingHandsOnly && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    {lang === "vi"
                      ? "Phong cách Cooking ASMR đang chọn là tay/POV: các cảnh nấu chỉ quay tay. Nếu bạn tải ảnh nhân vật, người đó sẽ CHỈ xuất hiện ở clip cuối — ngồi vào bàn và nếm miếng đầu tiên, quay rõ mặt."
                      : "The selected Cooking ASMR profile is hands/POV: cooking scenes show hands only. If you upload a character, they appear ONLY in the final clip — seated at the table tasting the first bite, face clearly visible."}
                  </span>
                </div>
              )}
              {fromStudio && (
                <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm text-primary">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>{lang === "vi" ? "Đã nhận ảnh đã duyệt từ Image Studio làm ảnh tham chiếu nhân vật." : "Approved images from Image Studio loaded as character references."}</span>
                </div>
              )}
              <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/[0.03] p-4">
                <label className="text-sm font-semibold">
                  {lang === "vi"
                    ? "Phong cách nhân vật và thế giới video"
                    : "Character and video-world style"}
                </label>
                <Select
                  value={characterRepresentation}
                  onChange={(e) =>
                    setCharacterRepresentation(e.target.value as CharacterRepresentation)
                  }
                  options={localizedCreativeOptions(CREATIVE_CHARACTER_OPTIONS, lang)}
                />
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Kịch bản quyết định địa điểm, địa hình, kiến trúc, đạo cụ và hành động; lựa chọn này quyết định cách toàn bộ nhân vật, bối cảnh, sheet, thumbnail, storyboard và video được thể hiện. Bối cảnh không bị thay bằng phông nền mẫu."
                    : "The script decides location, terrain, architecture, props and action; this choice decides how the complete cast, setting, sheets, thumbnail, storyboard and video are rendered. The setting is never replaced by a generic backdrop."}
                </p>
                {hasCharacterUploads && explicitStylizedRepresentation ? (
                  <p className="text-xs font-medium text-amber-700">
                    {lang === "vi"
                      ? "Đang chọn phong cách cách điệu nhưng có ảnh thật được khai báo. Hãy bỏ ảnh/tắt ô Có ảnh thật trước khi dựng; app sẽ không âm thầm đổi lựa chọn này thành người thật."
                      : "A stylized medium is selected while real-person references are declared. Remove those references before generation; the app will not silently change this choice to live action."}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {creativeOptionDescription(
                      CREATIVE_CHARACTER_OPTIONS,
                      effectiveCharacterRepresentation,
                      lang
                    )}
                  </p>
                )}
              </div>
              <div className="space-y-1.5 rounded-lg border border-primary/30 bg-primary/[0.03] p-3">
                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                  <Users className="h-4 w-4 shrink-0" />
                  <span>{lang === "vi" ? "Video nhiều nhân vật? Thêm TỪNG NGƯỜI MỘT" : "Multiple characters? Add them ONE BY ONE"}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Mỗi nhân vật: ① nhập TÊN → ② bật 👶 nếu là trẻ em → ③ tải đúng 1 ảnh CHÍNH DIỆN rõ mặt → ④ bấm \"➕ Thêm nhân vật\". Người tiếp theo phải thêm thành một nhân vật riêng. Tên nên trùng với vai trong kịch bản để hệ thống gán đúng mặt và lời thoại."
                    : "For each character: ① enter their NAME → ② toggle 👶 if needed → ③ upload exactly 1 clear FRONT-FACING photo → ④ click \"➕ Add character\". Add the next person separately. Match script names so faces and dialogue bind correctly."}
                </p>
              </div>

              {/* Preset dàn nhân vật — dùng lại cast cho nhiều dự án giống nhau. */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-3">
                <span className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Preset dàn nhân vật (dùng lại cho nhiều dự án):"
                    : "Cast preset (reuse across projects):"}
                </span>
                <Button type="button" variant="outline" size="sm" disabled={characters.length === 0 && !charName.trim()} onClick={saveCastPreset}>
                  💾 {lang === "vi" ? "Lưu preset" : "Save preset"}
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={!hasPreset} onClick={loadCastPreset}>
                  📥 {lang === "vi" ? "Nạp preset" : "Load preset"}
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={!hasPreset} onClick={clearCastPreset}>
                  🗑️ {lang === "vi" ? "Xóa preset" : "Clear preset"}
                </Button>
                {hasPreset && (
                  <span className="text-xs text-emerald-600">
                    {presetStatus === "saved"
                      ? (lang === "vi" ? "• đã lưu cả ảnh chính diện" : "• preset and frontal photo saved")
                      : presetStatus === "loaded"
                        ? (lang === "vi" ? "• đã nạp preset và ảnh" : "• preset and photo loaded")
                        : (lang === "vi" ? "• đã có preset đang lưu" : "• a preset is saved")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
                <span className="text-sm font-medium">{lang === "vi" ? "👥 Số nhân vật:" : "👥 Characters:"}</span>
                {[1, 2, 3, 4].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    variant={characters.length === n ? "default" : "outline"}
                    onClick={() => setCastCount(n)}
                    aria-pressed={characters.length === n}
                  >
                    {n}
                  </Button>
                ))}
                <span className="basis-full text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Tạo sẵn thẻ cho từng người — đặt tên, gắn ảnh mặt và đồ đang bán (thời trang) ngay trong thẻ."
                    : "Creates a card per person — name them and attach their face photo and the clothes they sell right in the card."}
                </span>
              </div>

              {characters.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">
                    {lang === "vi" ? `Dàn nhân vật đã thêm (${characters.length})` : `Cast added (${characters.length})`}
                  </p>
                  {characters.map((c, i) => (
                    <div key={i} className="space-y-2 rounded-lg border p-3">
                      <div className="flex items-center gap-2">
                        <Input
                          className="h-8 flex-1"
                          value={c.name}
                          onChange={(e) => updateCharacter(i, { name: e.target.value })}
                          aria-label={lang === "vi" ? `Tên nhân vật ${i + 1}` : `Character ${i + 1} name`}
                        />
                        <button
                          type="button"
                          onClick={() => updateCharacter(i, { isChild: !c.isChild })}
                          aria-pressed={!!c.isChild}
                          title={lang === "vi" ? "Trẻ em" : "Child"}
                          className={`rounded-full border px-2.5 py-1 text-xs ${c.isChild ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary/50"}`}
                        >
                          👶 {lang === "vi" ? "Trẻ em" : "Child"}
                        </button>
                        <Button variant="ghost" size="sm" onClick={() => setCharacters((p) => p.filter((_, j) => j !== i))}>
                          {L("remove")}
                        </Button>
                      </div>
                      {!c.isChild && (
                        <MakeupPicker lang={lang} value={c.makeup ?? "auto"} onChange={(makeup) => updateCharacter(i, { makeup })} />
                      )}
                      {(c.role || c.appearance || c.heightCm) && (
                        <p className="text-xs text-muted-foreground">
                          {c.role}{c.appearance ? ` — ${c.appearance}` : ""}{c.heightCm ? ` · ${c.heightCm} cm` : ""} · {BODY_TYPE_LABEL[c.bodyType][lang]}
                        </p>
                      )}
                      <ImageUploader
                        images={c.images}
                        onChange={(images) => updateCharacter(i, { images: images.slice(0, 1), hasRealPhoto: images.length > 0 })}
                        maxImages={1}
                        label={lang === "vi" ? `Ảnh chính diện của ${c.name.trim() || "nhân vật"} (tuỳ chọn)` : `Frontal photo of ${c.name.trim() || "the character"} (optional)`}
                      />
                      <OutfitEditor
                        lang={lang}
                        wearerName={c.name}
                        value={c.outfit}
                        defaultChild={c.isChild}
                        onChange={(outfit) => updateCharacter(i, { outfit })}
                        analyze={analyzeOutfit}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 rounded-lg border border-dashed p-4">
                <p className="text-sm font-semibold">
                  ➕ {lang === "vi" ? `Nhân vật thứ ${characters.length + 1}` : `Character #${characters.length + 1}`}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <Input value={charName} onChange={(e) => setCharName(e.target.value)} placeholder={L("charName")} />
                  <Input value={charRole} onChange={(e) => setCharRole(e.target.value)} placeholder={L("charRole")} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      {lang === "vi" ? "Chiều cao (cm)" : "Height (cm)"}
                    </label>
                    <Input
                      type="number"
                      min={50}
                      max={230}
                      value={charHeightCm}
                      onChange={(e) => setCharHeightCm(e.target.value)}
                      placeholder={lang === "vi" ? "VD: 170" : "e.g. 170"}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      {lang === "vi" ? "Vóc dáng" : "Body type"}
                    </label>
                    <Select
                      value={charBodyType}
                      onChange={(e) => setCharBodyType(e.target.value as CharacterEntry["bodyType"])}
                      options={([
                        "slim",
                        "standard",
                        "stocky",
                      ] as CharacterEntry["bodyType"][]).map((value) => ({
                        value,
                        label: BODY_TYPE_LABEL[value][lang],
                      }))}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCharIsChild((v) => !v)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    charIsChild
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input hover:border-primary/50"
                  }`}
                >
                  👶 {lang === "vi" ? "Nhân vật này là TRẺ EM (khoá đúng độ tuổi, vóc dáng trẻ con)" : "This character is a CHILD (locked child age & proportions)"}
                </button>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    {lang === "vi" ? "Mô tả ngoại hình (chọn nhanh)" : "Appearance (quick pick)"}
                  </label>
                  <Select
                    value={charApprSel}
                    onChange={(e) => setCharApprSel(e.target.value)}
                    options={CHAR_APPR_OPTIONS[lang]}
                    placeholder={lang === "vi" ? "Chọn mô tả..." : "Choose..."}
                  />
                  {charApprSel === CUSTOM && (
                    <Input value={charAppearance} onChange={(e) => setCharAppearance(e.target.value)} placeholder={L("charAppearance")} />
                  )}
                </div>
                {/* Nano Flow accepts one frontal identity photo directly in the
                    Storyboard app and embeds it in the manifest. The legacy
                    extension-side attachment remains available when no image is
                    uploaded, preserving old projects and workflows. */}
                {NANO_FLOW_TEXT_ONLY ? (
                  <>
                    <ImageUploader
                      images={charImages}
                      onChange={(images) => {
                        const frontalImage = images.slice(0, 1);
                        setCharImages(frontalImage);
                        setCharHasRealPhoto(frontalImage.length > 0);
                      }}
                      maxImages={1}
                      label={
                        lang === "vi"
                          ? `Ảnh chính diện của ${charName.trim() || "nhân vật này"} (1 ảnh duy nhất)`
                          : `Frontal photo of ${charName.trim() || "this character"} (one image only)`
                      }
                      hint={
                        lang === "vi"
                          ? "Chọn ảnh rõ toàn bộ khuôn mặt, nhìn chính diện. Ảnh sẽ được nén và nhúng thẳng vào manifest."
                          : "Choose one clear, front-facing full-face photo. It will be compressed and embedded directly in the manifest."
                      }
                    />
                    {charImages.length > 0 ? (
                      <p className="text-xs font-medium text-emerald-600">
                        {lang === "vi"
                          ? "Đã khóa ảnh chính diện: extension sẽ tự nạp ảnh này từ manifest."
                          : "Frontal reference locked: the extension will load it automatically from the manifest."}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCharHasRealPhoto((v) => !v)}
                        className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                          charHasRealPhoto
                            ? "border-emerald-500 bg-emerald-500/10 text-emerald-700"
                            : "border-input hover:border-primary/50"
                        }`}
                      >
                        {charHasRealPhoto ? "✅" : "⬜"}{" "}
                        {lang === "vi"
                          ? "Không tải ở đây — tôi sẽ gắn ảnh thật thủ công tại extension"
                          : "Do not upload here — I will attach the real photo manually in the extension"}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <ImageUploader
                      images={charImages}
                      onChange={setCharImages}
                      maxImages={1}
                      label={
                        lang === "vi"
                          ? `Ảnh chính diện của ${charName.trim() || "nhân vật này"} (1 ảnh duy nhất)`
                          : `Frontal photo of ${charName.trim() || "this character"} (one image only)`
                      }
                      hint={L("charPhotosHint")}
                    />
                    {charImages.length > 0 && (
                      <p className="text-xs font-medium text-emerald-600">
                        {lang === "vi"
                          ? "Reference Lock đang bật: ảnh nhân vật sẽ được gửi trực tiếp vào model tạo hình, không chỉ chuyển thành mô tả chữ."
                          : "Reference Lock is active: character photos go directly to the image model, not only into a text description."}
                      </p>
                    )}

                    <CharacterStudio
                      sourceImages={charImages}
                      onApprove={(img) => setCharImages([img])}
                    />
                  </>
                )}

                {!charIsChild && <MakeupPicker lang={lang} value={charMakeup} onChange={setCharMakeup} />}
                <OutfitEditor
                  lang={lang}
                  wearerName={charName}
                  value={charOutfit}
                  defaultChild={charIsChild}
                  onChange={setCharOutfit}
                  analyze={analyzeOutfit}
                />

                <Button onClick={addCharacter} disabled={!charName.trim()} className="w-full gap-2">
                  ➕ {lang === "vi"
                    ? charName.trim()
                      ? `Thêm "${charName.trim()}" vào dàn nhân vật`
                      : "Nhập tên nhân vật trước"
                    : charName.trim()
                      ? `Add "${charName.trim()}" to the cast`
                      : "Enter a name first"}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Sau khi thêm, form trống lại để bạn nhập nhân vật tiếp theo."
                    : "After adding, the form resets for the next character."}
                </p>
              </div>

              {/* Fixed identity-reference layout: two portraits per person + environment overview. */}
              <div className="space-y-1.5 rounded-lg border border-dashed p-3">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "Bố cục ảnh tham chiếu cố định" : "Fixed reference layout"}
                </label>
                <p className="text-xs text-muted-foreground">{L("refExprHint")}</p>
              </div>
            </>
          )}

          {/* ── Step 3: Products ──────────────────────────────────── */}
          {step === 2 && (
            <>
              {genre === "cooking" ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-primary/40 bg-primary/[0.04] p-4">
                    <div className="flex items-start gap-3">
                      <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <div>
                        <p className="font-semibold">
                          {lang === "vi" ? "Cooking Intake — đọc công thức trước khi dựng" : "Cooking Intake — parse before directing"}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {lang === "vi"
                            ? "Dán nguyên liệu, định lượng và các bước. Có thể tải ảnh trang sách rõ nét; Gemini Vision sẽ OCR thành dữ liệu có cấu trúc để bạn kiểm tra. Ảnh sách không bị gửi lặp lại qua các bước dựng storyboard."
                            : "Paste ingredients, quantities and steps, or upload clear cookbook pages. Gemini Vision converts them into reviewable structured data; source pages are not resent through storyboard stages."}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border p-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">
                        {lang === "vi" ? "Công thức / nguyên liệu (ô nhập tự do)" : "Recipe / ingredients (free-form input)"}
                      </label>
                      <Textarea
                        value={cookingSourceText}
                        onChange={(e) => {
                          setCookingSourceText(e.target.value);
                          setCookingRecipe(null);
                        }}
                        rows={10}
                        placeholder={
                          lang === "vi"
                            ? "Dán thẳng nội dung:\nKhẩu phần: 2\n- Udon đông lạnh: 2 phần, 120g/phần\n- Thịt băm: 150g\n...\nBước 1..."
                            : "Paste the full recipe, quantities and ordered steps here..."
                        }
                        className="font-mono text-sm"
                      />
                    </div>

                    <ImageUploader
                      images={cookingSourceImages}
                      onChange={(images) => {
                        setCookingSourceImages(images);
                        setCookingRecipe(null);
                      }}
                      maxImages={4}
                      label={lang === "vi" ? "Ảnh trang sách / công thức để OCR" : "Cookbook / recipe pages for OCR"}
                      hint={
                        lang === "vi"
                          ? "Tối đa 4 ảnh rõ chữ. Nên chụp thẳng trang, đủ sáng, không cắt mất cột nguyên liệu."
                          : "Up to 4 legible pages. Shoot straight-on, well lit, with ingredient columns intact."
                      }
                    />

                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">
                        {lang === "vi" ? "Phong cách đạo diễn nấu ăn" : "Cooking direction style"}
                      </label>
                      <Select
                        value={cookingStyle}
                        onChange={(e) => {
                          const nextStyle = e.target.value as CookingStyle;
                          setCookingStyle(nextStyle);
                          if (["nature_asmr", "kitchen_asmr", "pov_hands"].includes(nextStyle))
                            setForceVietnameseDialogue(false);
                        }}
                        options={[
                          { value: "nature_asmr", label: lang === "vi" ? "Thiên nhiên ASMR — tay/POV, lửa, cảnh quan" : "Nature ASMR — hands/POV, fire, landscape" },
                          { value: "kitchen_asmr", label: lang === "vi" ? "Bếp ASMR — macro, tiếng dụng cụ/nguyên liệu" : "Kitchen ASMR — macro ingredient/tool sound" },
                          { value: "pov_hands", label: lang === "vi" ? "POV đôi tay — góc nhìn người nấu" : "Hands POV — cook's viewpoint" },
                          { value: "fast_cut", label: lang === "vi" ? "Công thức nhanh — tiết tấu dồn, speed-ramp" : "Fast recipe — brisk visual speed ramps" },
                          { value: "cinematic_food", label: lang === "vi" ? "Food film điện ảnh — chất liệu, hơi nóng, ánh sáng" : "Cinematic food film — texture, steam, light" },
                        ]}
                      />
                    </div>

                    <Button
                      type="button"
                      onClick={() => void runCookingAnalysis()}
                      disabled={cookingAnalyzing || (!cookingSourceText.trim() && cookingSourceImages.length === 0 && storyIdea.trim().length < 80)}
                      className="w-full gap-2"
                    >
                      {cookingAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      {cookingAnalyzing
                        ? lang === "vi" ? "Đang OCR và chuẩn hóa định lượng..." : "Reading and normalizing quantities..."
                        : lang === "vi" ? "Phân tích nguyên liệu & định lượng" : "Analyze ingredients & quantities"}
                    </Button>
                    {cookingAnalysisError && (
                      <div className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{cookingAnalysisError}</span>
                      </div>
                    )}
                  </div>

                  {cookingRecipe && (
                    <div className="space-y-4 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.03] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="grid flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_140px]">
                          <Input
                            value={cookingRecipe.dish_name}
                            onChange={(e) => setCookingRecipe((current) => current ? { ...current, dish_name: e.target.value } : current)}
                            placeholder={lang === "vi" ? "Tên món" : "Dish name"}
                            className="font-semibold"
                          />
                          <Input
                            value={cookingRecipe.servings}
                            onChange={(e) => setCookingRecipe((current) => current ? { ...current, servings: e.target.value } : current)}
                            placeholder={lang === "vi" ? "Khẩu phần" : "Servings"}
                          />
                          <p className="text-xs text-muted-foreground sm:col-span-2">
                            OCR {Math.round(cookingRecipe.confidence * 100)}% · {lang === "vi" ? "hãy duyệt trước khi dựng" : "review before generation"}
                          </p>
                        </div>
                        <Badge variant="secondary">
                          {cookingRecipe.ingredients.length} {lang === "vi" ? "nguyên liệu" : "ingredients"} · {cookingRecipe.steps.length} {lang === "vi" ? "bước" : "steps"}
                        </Badge>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium">
                          {lang === "vi" ? "Kiểm tra định lượng — có thể sửa trực tiếp" : "Review quantities — editable"}
                        </p>
                        {cookingRecipe.ingredients.map((ingredient, index) => (
                          <div key={ingredient.id} className="grid grid-cols-12 gap-2 rounded-lg border bg-background p-2">
                            <Input
                              value={ingredient.name}
                              onChange={(e) => setCookingRecipe((current) => current ? {
                                ...current,
                                ingredients: current.ingredients.map((item, itemIndex) => itemIndex === index ? { ...item, name: e.target.value } : item),
                              } : current)}
                              className="col-span-12 sm:col-span-5"
                              aria-label={lang === "vi" ? "Tên nguyên liệu" : "Ingredient name"}
                            />
                            <Input
                              value={ingredient.amount}
                              onChange={(e) => setCookingRecipe((current) => current ? {
                                ...current,
                                ingredients: current.ingredients.map((item, itemIndex) => itemIndex === index ? { ...item, amount: e.target.value } : item),
                              } : current)}
                              placeholder={lang === "vi" ? "Số lượng" : "Amount"}
                              className="col-span-5 sm:col-span-2"
                            />
                            <Input
                              value={ingredient.unit}
                              onChange={(e) => setCookingRecipe((current) => current ? {
                                ...current,
                                ingredients: current.ingredients.map((item, itemIndex) => itemIndex === index ? { ...item, unit: e.target.value } : item),
                              } : current)}
                              placeholder={lang === "vi" ? "Đơn vị" : "Unit"}
                              className="col-span-3 sm:col-span-2"
                            />
                            <Input
                              value={ingredient.preparation}
                              onChange={(e) => setCookingRecipe((current) => current ? {
                                ...current,
                                ingredients: current.ingredients.map((item, itemIndex) => itemIndex === index ? { ...item, preparation: e.target.value } : item),
                              } : current)}
                              placeholder={lang === "vi" ? "Sơ chế" : "Prep"}
                              className="col-span-4 sm:col-span-3"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Mise en place</p>
                          {cookingRecipe.mise_en_place.map((group) => (
                            <div key={`${group.order}-${group.vessel}`} className="rounded-lg border bg-background p-2 text-xs">
                              <span className="font-medium">{group.order}. {group.vessel}</span>
                              <span className="text-muted-foreground"> — {group.ingredient_ids.map((id) => cookingRecipe.ingredients.find((item) => item.id === id)?.name ?? id).join(", ")}</span>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-2">
                          <p className="text-sm font-medium">{lang === "vi" ? "Trình tự nấu đã khóa" : "Locked cooking order"}</p>
                          {cookingRecipe.steps.map((recipeStep, stepIndex) => (
                            <div key={recipeStep.order} className="space-y-1.5 rounded-lg border bg-background p-2 text-xs">
                              <Input
                                value={recipeStep.title}
                                onChange={(e) => setCookingRecipe((current) => current ? {
                                  ...current,
                                  steps: current.steps.map((item, itemIndex) => itemIndex === stepIndex ? { ...item, title: e.target.value } : item),
                                } : current)}
                                className="h-8 font-medium"
                                aria-label={lang === "vi" ? `Tên bước ${recipeStep.order}` : `Step ${recipeStep.order} title`}
                              />
                              <Textarea
                                value={recipeStep.action}
                                onChange={(e) => setCookingRecipe((current) => current ? {
                                  ...current,
                                  steps: current.steps.map((item, itemIndex) => itemIndex === stepIndex ? { ...item, action: e.target.value } : item),
                                } : current)}
                                rows={2}
                                className="resize-none text-xs"
                                aria-label={lang === "vi" ? `Thao tác bước ${recipeStep.order}` : `Step ${recipeStep.order} action`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {cookingRecipe.uncertainties.length > 0 && (
                        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-300">
                          <p className="font-medium">{lang === "vi" ? "Cần kiểm tra lại từ ảnh" : "Needs source review"}</p>
                          <ul className="mt-1 list-disc space-y-1 pl-4">
                            {cookingRecipe.uncertainties.map((note, index) => <li key={index}>{note}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="space-y-3 rounded-xl border border-dashed p-4">
                      <div>
                        <p className="text-sm font-semibold">{lang === "vi" ? "Ảnh thành phẩm — dùng cho Hook và payoff" : "Finished dish — Hook and payoff reference"}</p>
                        <p className="text-xs text-muted-foreground">{lang === "vi" ? "Đây là ảnh món hoàn chỉnh, không phải ảnh bao bì sản phẩm." : "This is a finished-dish reference, not product packaging."}</p>
                      </div>
                      <Input
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        placeholder={lang === "vi" ? "Tên món / ảnh thành phẩm" : "Dish / finished photo name"}
                      />
                      {/* Nano Flow: finished-dish reference is attached in the extension. */}
                      {!NANO_FLOW_TEXT_ONLY && (
                        <ImageUploader
                          images={prodImages}
                          onChange={setProdImages}
                          maxImages={3}
                          label={lang === "vi" ? "Ảnh món hoàn chỉnh" : "Finished-dish photos"}
                          hint={lang === "vi" ? "1-3 góc; ảnh chính nên rõ hơi nóng, xốt và topping." : "1-3 angles; make steam, sauce and toppings legible."}
                        />
                      )}
                    </div>

                    <div className="space-y-3 rounded-xl border border-dashed p-4">
                      <div>
                        <p className="text-sm font-semibold">{lang === "vi" ? "Ảnh nguyên liệu — tùy chọn" : "Ingredient reference — optional"}</p>
                        <p className="text-xs text-muted-foreground">{lang === "vi" ? "Dùng để khóa màu sắc, hình dạng và trạng thái thật; định lượng lấy từ Recipe IR." : "Locks real colour/form/state; quantities come from Recipe IR."}</p>
                      </div>
                      <Input
                        value={ingName}
                        onChange={(e) => setIngName(e.target.value)}
                        placeholder={lang === "vi" ? "VD: Bộ nguyên liệu Udon" : "e.g. Udon ingredient set"}
                      />
                      {/* Nano Flow: ingredient photos are attached in the extension. */}
                      {!NANO_FLOW_TEXT_ONLY && (
                        <ImageUploader
                          images={ingImages}
                          onChange={setIngImages}
                          maxImages={2}
                          label={lang === "vi" ? "Ảnh tổng hợp / ảnh từng nguyên liệu" : "Ingredient set / individual references"}
                          hint={lang === "vi" ? "Không bắt buộc phải gõ tên nếu đã có Recipe IR." : "A name is optional once Recipe IR exists."}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Package className="h-4 w-4 shrink-0" />
                <span>{L("prodHint")}</span>
              </div>

              {products.length > 0 && (
                <div className="space-y-2">
                  {products.map((p, i) => (
                    <div key={i} className="flex items-start justify-between rounded-lg border p-3">
                      <div className="flex gap-3">
                        {p.images.length > 0 && (
                          <div className="flex gap-1">
                            {p.images.map((img) => (
                              <img key={img.id} src={img.preview} alt="" className="h-12 w-12 rounded object-cover" />
                            ))}
                          </div>
                        )}
                        <div>
                          <p className="font-medium">
                            {p.name}
                            {genre !== "cooking" && (
                              <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                                {p.kind === "outfit"
                                  ? lang === "vi" ? `Trang phục${p.wornBy ? ` · ${p.wornBy} mặc` : ""}` : `Outfit${p.wornBy ? ` · worn by ${p.wornBy}` : ""}`
                                  : p.kind === "prop"
                                    ? lang === "vi" ? "Đồ vật" : "Prop"
                                    : lang === "vi" ? "Sản phẩm" : "Product"}
                                {" · "}
                                {p.placement === "featured"
                                  ? lang === "vi" ? "làm nổi bật" : "featured"
                                  : lang === "vi" ? "lồng ghép tự nhiên" : "natural"}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">{p.description || L("noDesc")}</p>
                          <p className="text-xs text-muted-foreground">{p.images.length} {L("photos")}</p>
                          {p.link && (
                            <a href={p.link} target="_blank" rel="noreferrer" className="text-xs text-primary underline">
                              🛒 {shopName(p.link)}
                            </a>
                          )}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => { setProducts((prev) => prev.filter((_, j) => j !== i)); setProductIR(null); }}>
                        {L("remove")}
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 rounded-lg border border-dashed p-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Select
                    value={prodKind}
                    onChange={(e) => setProdKind(e.target.value as PlacementKind)}
                    options={[
                      { value: "product", label: lang === "vi" ? "Sản phẩm (bán hàng)" : "Product (to sell)" },
                      { value: "outfit", label: lang === "vi" ? "Trang phục cho nhân vật mặc" : "Outfit worn by a character" },
                      { value: "prop", label: lang === "vi" ? "Đồ vật / phụ kiện trong cảnh" : "Prop / accessory in the scene" },
                    ]}
                  />
                  <Select
                    value={prodPlacement}
                    onChange={(e) => setProdPlacement(e.target.value as PlacementMode)}
                    options={[
                      { value: "natural", label: lang === "vi" ? "Lồng ghép tự nhiên vào câu chuyện" : "Natural placement in the story" },
                      { value: "featured", label: lang === "vi" ? "Làm nổi bật + nhắc tới + kêu gọi mua" : "Featured + mentioned + CTA" },
                    ]}
                  />
                </div>
                {prodKind === "outfit" && (
                  <Select
                    value={prodWornBy}
                    onChange={(e) => setProdWornBy(e.target.value)}
                    placeholder={lang === "vi" ? "Nhân vật mặc trang phục này (mặc định: nhân vật chính)" : "Character wearing it (default: main character)"}
                    options={[
                      ...characters.map((c) => c.name),
                      ...(charName.trim() && !characters.some((c) => c.name === charName.trim()) ? [charName.trim()] : []),
                    ].filter(Boolean).map((name) => ({ value: name, label: name }))}
                  />
                )}
                <Input value={prodName} onChange={(e) => { setProdName(e.target.value); setProductIR(null); }} placeholder={prodKind === "outfit" ? (lang === "vi" ? "Tên trang phục (vd: Áo blazer kem nữ)" : "Outfit name") : L("prodName")} />
                <Input
                  value={prodLink}
                  onChange={(e) => setProdLink(e.target.value)}
                  placeholder={lang === "vi" ? "Link sản phẩm Shopee / Amazon / Lazada / TikTok Shop (tuỳ chọn)" : "Shopee / Amazon / Lazada / TikTok Shop link (optional)"}
                />
                {prodLink.trim() && !normalizeShopLink(prodLink) && (
                  <p className="text-xs text-red-600">{lang === "vi" ? "Link chưa hợp lệ — dán đầy đủ dạng https://…" : "Invalid link — paste a full https://… URL"}</p>
                )}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    {lang === "vi" ? "Mô tả sản phẩm (chọn nhanh)" : "Product description (quick pick)"}
                  </label>
                  <Select
                    value={prodDescSel}
                    onChange={(e) => setProdDescSel(e.target.value)}
                    options={PROD_DESC_OPTIONS[lang]}
                    placeholder={lang === "vi" ? "Chọn mô tả..." : "Choose..."}
                  />
                  {prodDescSel === CUSTOM && (
                    <Input value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} placeholder={L("prodDesc")} />
                  )}
                </div>
                {/* Nano Flow: real product photos are attached in the extension;
                    here the product is declared by name + description only. */}
                {/* Product / outfit / prop photos are the visual authority in every genre. */}
                {(!NANO_FLOW_TEXT_ONLY || genre !== "cooking" || isAffiliateMode || peopleFreeShoot) && (
                  <>
                    {prodLink.trim() && prodImages.length === 0 && (
                      <p className="text-xs text-amber-600">
                        {lang === "vi"
                          ? "Shopee/Amazon không cho tự đọc ảnh từ link — hãy lưu 1–4 ảnh từ trang sản phẩm rồi tải lên đây để video giữ đúng sản phẩm/trang phục."
                          : "Shopee/Amazon block reading images from a link — save 1–4 photos from the product page and upload them here."}
                      </p>
                    )}
                    {peopleFreeShoot && (
                      <p className="text-xs text-muted-foreground">
                        {lang === "vi"
                          ? "Quay chỉ sản phẩm: nên tải 3–4 ảnh nhiều góc (chính diện, cạnh, mặt sau, chi tiết) — mọi khung hình đều lấy sản phẩm từ các ảnh này."
                          : "Product-only shoot: upload 3–4 angles (front, side, back, detail) — every frame takes the product from these images."}
                      </p>
                    )}
                    <ImageUploader
                      images={prodImages}
                      onChange={(images) => { setProdImages(images); setProductIR(null); }}
                      maxImages={4}
                      label={L("prodPhotos")}
                      hint={L("prodPhotosHint")}
                    />
                    {prodImages.length > 0 && (
                      <p className="text-xs font-medium text-emerald-600">
                        {lang === "vi"
                          ? "Product Reference Lock đang bật: hình dáng, màu sắc và chi tiết sản phẩm tải lên là nguồn ưu tiên cao nhất."
                          : "Product Reference Lock is active: the uploaded design, colour and details are authoritative."}
                      </p>
                    )}
                  </>
                )}
                <Button variant="outline" size="sm" onClick={addProduct} disabled={!prodName.trim()}>
                  {L("addProduct")}
                </Button>
              </div>

              {isAffiliateMode && (
                <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4">
                  <div>
                    <p className="text-sm font-semibold">{lang === "vi" ? "Phân tích & duyệt Product IR (bắt buộc)" : "Analyze & approve Product IR (required)"}</p>
                    <p className="text-xs text-muted-foreground">
                      {lang === "vi" ? "Chỉ gọi Vision một lần. Sau đó bạn kiểm tra công dụng và claim; bước dựng không phân tích ảnh sản phẩm lần hai." : "Vision runs once. Review uses and claims; storyboard generation will not analyze the product again."}
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Textarea value={affiliateVerifiedUses} onChange={(e) => { setAffiliateVerifiedUses(e.target.value); setProductIR(null); }} rows={3} placeholder={lang === "vi" ? "Công dụng đã biết / cách dùng đúng" : "Verified uses / correct operation"} />
                    <Textarea value={affiliateVerifiedClaims} onChange={(e) => { setAffiliateVerifiedClaims(e.target.value); setProductIR(null); }} rows={3} placeholder={lang === "vi" ? "Claim được phép nói (không có thì để trống)" : "Approved claims (leave blank if none)"} />
                  </div>
                  <Button type="button" onClick={runProductAnalysis} disabled={productAnalyzing || (products.length === 0 && prodImages.length === 0)} className="gap-2">
                    {productAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {lang === "vi" ? "Phân tích ảnh sản phẩm 1 lần" : "Analyze product images once"}
                  </Button>
                  {productAnalysisError && <p className="text-xs font-medium text-red-600">{productAnalysisError}</p>}
                  {productIR && (
                    <div className="space-y-3 rounded-lg border bg-background p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">{productIR.product_name}</p>
                          <p className="text-xs text-muted-foreground">{productIR.detected_category} · {Math.round(productIR.confidence * 100)}% vision confidence</p>
                        </div>
                        <Badge variant={productIR.review_status === "approved" ? "default" : "secondary"}>
                          {productIR.review_status === "approved" ? (lang === "vi" ? "Đã duyệt" : "Approved") : (lang === "vi" ? "Chờ duyệt" : "Pending")}
                        </Badge>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">{lang === "vi" ? "Công dụng sẽ dùng trong kịch bản" : "Uses allowed in script"}</label>
                          <Textarea rows={4} value={productIR.probable_uses.join("\n")} onChange={(e) => setProductIR({ ...productIR, probable_uses: e.target.value.split("\n").map((v) => v.trim()).filter(Boolean), review_status: "pending" })} />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">{lang === "vi" ? "Claim được phép" : "Approved claims"}</label>
                          <Textarea rows={4} value={productIR.approved_claims.join("\n")} onChange={(e) => setProductIR({ ...productIR, approved_claims: e.target.value.split("\n").map((v) => v.trim()).filter(Boolean), review_status: "pending" })} />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">{lang === "vi" ? "Cách thao tác vật lý" : "Physical handling"}</label>
                          <Textarea rows={4} value={productIR.handling_contract.join("\n")} onChange={(e) => setProductIR({ ...productIR, handling_contract: e.target.value.split("\n").map((v) => v.trim()).filter(Boolean), review_status: "pending" })} />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium">{lang === "vi" ? "Bối cảnh sử dụng phù hợp" : "Recommended use settings"}</label>
                          <Textarea rows={4} value={productIR.recommended_environments.join("\n")} onChange={(e) => setProductIR({ ...productIR, recommended_environments: e.target.value.split("\n").map((v) => v.trim()).filter(Boolean), review_status: "pending" })} />
                        </div>
                      </div>
                      {productIR.prohibited_claims.length > 0 && (
                        <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-2 text-xs text-amber-800 dark:text-amber-300">
                          <span className="font-semibold">{lang === "vi" ? "Không được nói: " : "Do not claim: "}</span>{productIR.prohibited_claims.join("; ")}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setProductIR({ ...productIR, review_status: productIR.review_status === "approved" ? "pending" : "approved" })}
                        className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${productIR.review_status === "approved" ? "border-emerald-600 bg-emerald-600 text-white" : "border-input hover:border-emerald-500"}`}
                      >
                        {productIR.review_status === "approved" ? "✅" : "⬜"} {lang === "vi" ? "Tôi đã kiểm tra công dụng và claim quảng cáo" : "I reviewed product uses and advertising claims"}
                      </button>
                      <Input value={affiliateDisclosure} onChange={(e) => setAffiliateDisclosure(e.target.value)} placeholder={lang === "vi" ? "Nhãn công khai affiliate" : "Affiliate disclosure"} />
                    </div>
                  )}
                </div>
              )}

              {/* Non-cooking auxiliary object/component references (named) */}
              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <Package className="h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium text-foreground">{L("ingTitle")}</p>
                  <p className="text-xs">{L("ingHint")}</p>
                </div>
              </div>

              {ingredients.length > 0 && (
                <div className="space-y-2">
                  {ingredients.map((g, i) => (
                    <div key={i} className="flex items-start justify-between rounded-lg border p-3">
                      <div className="flex gap-3">
                        {g.images.length > 0 && (
                          <div className="flex gap-1">
                            {g.images.map((img) => (
                              <img key={img.id} src={img.preview} alt="" className="h-12 w-12 rounded object-cover" />
                            ))}
                          </div>
                        )}
                        <div>
                          <p className="font-medium">{g.name}</p>
                          <p className="text-xs text-muted-foreground">{g.description || L("noDesc")}</p>
                          <p className="text-xs text-muted-foreground">{g.images.length} {L("photos")}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setIngredients((prev) => prev.filter((_, j) => j !== i))}>
                        {L("remove")}
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 rounded-lg border border-dashed p-4">
                <Input value={ingName} onChange={(e) => setIngName(e.target.value)} placeholder={L("ingName")} />
                <Input value={ingDesc} onChange={(e) => setIngDesc(e.target.value)} placeholder={L("ingDesc")} />
                {/* Nano Flow: object/component photos are attached in the
                    extension; declare the object by name + description only. */}
                {!NANO_FLOW_TEXT_ONLY && (
                  <ImageUploader
                    images={ingImages}
                    onChange={setIngImages}
                    maxImages={2}
                    label={L("ingImage")}
                    hint={L("ingImageHint")}
                  />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addIngredient}
                  disabled={!ingName.trim() || (!NANO_FLOW_TEXT_ONLY && ingImages.length === 0)}
                >
                  {L("addIngredient")}
                </Button>
              </div>
                </>
              )}
            </>
          )}

          {/* ── Step 4: Background ───────────────────────────────── */}
          {step === 3 && (
            <>
              {genre === "cooking" && (
                <div className="rounded-lg border border-primary/30 bg-primary/[0.03] p-3 text-xs leading-relaxed text-muted-foreground">
                  {lang === "vi"
                    ? cookingStyle === "nature_asmr"
                      ? "Ảnh ở bước này là địa điểm thật bạn muốn dùng cho video, không phải ảnh chụp kênh tham khảo phong cách. Nếu không tải, hệ thống chỉ dùng bối cảnh bạn đã mô tả và không tự mặc định núi, tuyết, hồ, rừng hay bếp đá."
                      : "Ảnh ở bước này khóa đúng không gian nấu của dự án. Hệ thống không lấy địa điểm, đạo cụ hay bố cục từ ảnh của một kênh tham khảo phong cách."
                    : "This step locks the project's actual cooking location. Style inspiration never supplies a creator's location, props or exact composition."}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{L("bgHint")}</span>
              </div>

              <SetDirectionPanel
                lang={lang}
                genre={genre}
                request={setRequest}
                onRequest={setSetRequest}
                styleId={setStyleId}
                onStyle={setSetStyleId}
                uploadMode={locationMode === "upload"}
              />

              {/* Cách 1 — location source: app auto vs upload & analyze per shot */}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={locationMode === "auto" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setLocationMode("auto")}
                >
                  {lang === "vi" ? "App tự chọn bối cảnh" : "App picks locations"}
                </Button>
                <Button
                  variant={locationMode === "upload" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setLocationMode("upload")}
                >
                  {lang === "vi" ? "Nạp & phân tích ảnh bối cảnh" : "Upload & analyze locations"}
                </Button>
              </div>
              {/* Số đoạn 10s. Số cảnh nhỏ trong mỗi đoạn giờ do app tự chia (3-5
                  cảnh theo hành động) — không còn ô chọn tay, tránh ép số gây lỗi. */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium">{L("segmentCount")}</label>
                {cuteKids ? (
                  // The cute-kids / parenting card owns the reel's length; the writer and director plan for that count.
                  <p className="rounded-md border border-pink-400/50 bg-pink-500/[0.06] px-3 py-2 text-xs">
                    🧒 {lang === "vi"
                      ? `${segmentCount} shot × 10 giây (~${segmentCount * 10}s) — đã chọn trong thẻ Bé cưng / Dạy con. Muốn đổi số shot, chỉnh trong thẻ rồi bấm tạo lại.`
                      : `${segmentCount} shots × 10 s (~${segmentCount * 10}s) — set on the cute-kids card. Change it there and build again.`}
                  </p>
                ) : (
                  <>
                    <Select value={String(segmentCount)} onChange={(e) => setSegmentCount(Number(e.target.value))} options={SEGMENT_OPTIONS.some((o) => o.value === String(segmentCount)) ? SEGMENT_OPTIONS : [...SEGMENT_OPTIONS, { value: String(segmentCount), label: `${segmentCount} (~${segmentCount * 10}s)` }].sort((a, b) => Number(a.value) - Number(b.value))} />
                    <p className="text-xs text-muted-foreground">{L("segmentCountHint")}</p>
                  </>
                )}
              </div>

              {locationMode === "auto" && roomCount(locationLibrary) > 0 && (
                <Button variant="outline" size="sm" onClick={() => setLocationMode("upload")}>
                  🏠 {lang === "vi" ? `Dùng bối cảnh đã lưu (${roomCount(locationLibrary)} phòng)` : `Use saved locations (${roomCount(locationLibrary)})`}
                </Button>
              )}
              {locationMode === "upload" && (
                <div className="space-y-2">
                  <LocationPresetPanel
                    lang={lang}
                    library={locationLibrary}
                    onChange={updateLocationLibrary}
                    segmentCount={segmentCount}
                    roomOnSegment={savedRoomOnSegment}
                    onToggleSegment={toggleSavedRoom}
                    seed={locationSeed}
                  />
                  <p className="text-xs text-muted-foreground">
                    {lang === "vi"
                      ? "Mỗi đoạn 10s tuỳ chọn nạp 1 bộ ảnh bối cảnh (3-5 ảnh CÙNG một nơi, nhiều góc). App phân tích để kịch bản + board bám ĐÚNG nơi. Bỏ trống đoạn nào = app tự chọn cho đoạn đó."
                      : "Optionally upload a location photo set (3-5 angles of the SAME place) per 10s segment. The app analyzes it so the script + board fit that place. Leave a segment empty = app picks for it."}
                  </p>
                  {Array.from({ length: segmentCount }, (_, k) => k + 1).map((n) => (
                    <div key={n} className="space-y-2 rounded-lg border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">
                          {lang === "vi" ? `Đoạn ${n}` : `Segment ${n}`}
                          {savedRoomOnSegment(n) && (
                            <span className="ml-2 text-xs font-normal text-emerald-700">🏠 {placeForSegment(backgrounds, n)?.name}</span>
                          )}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {roomCount(locationLibrary) > 0 && (
                            <Select
                              value={savedRoomOnSegment(n) ?? ""}
                              onChange={(e) => {
                                const id = e.target.value;
                                if (!id) setSegmentLocation(n, []);
                                else if (id !== savedRoomOnSegment(n)) toggleSavedRoom(id, n);
                              }}
                              options={[
                                { value: "", label: lang === "vi" ? "🏠 Lấy từ bối cảnh đã lưu…" : "🏠 From saved locations…" },
                                ...locationLibrary.groups.flatMap((g) =>
                                  g.rooms.filter((r) => r.images.length).map((r) => ({ value: r.id, label: `${g.name} · ${r.name}` }))
                                ),
                              ]}
                            />
                          )}
                          {segmentLocationImages(n).length > 0 && !savedRoomOnSegment(n) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setLocationSeed((prev) => ({ key: (prev?.key ?? 0) + 1, images: segmentLocationImages(n) }))}
                              title={lang === "vi" ? "Lưu ảnh của đoạn này thành một phòng trong bối cảnh đã lưu" : "Save these photos as a saved room"}
                            >
                              💾 {lang === "vi" ? "Lưu vào preset" : "Save to preset"}
                            </Button>
                          )}
                          {segmentLocationImages(n).length > 0 && segmentCount > 1 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => applyLocationToOtherSegments(n)}
                              title={lang === "vi" ? "Dùng bối cảnh này cho các đoạn đang trống" : "Use for empty segments"}
                            >
                              {lang === "vi" ? "⧉ Dùng cho các đoạn khác" : "⧉ Use for other segments"}
                            </Button>
                          )}
                        </div>
                      </div>
                      <ImageUploader
                        images={segmentLocationImages(n)}
                        onChange={(next) => setSegmentLocation(n, next)}
                        maxImages={5}
                        label={lang === "vi" ? "Ảnh bối cảnh (tuỳ chọn)" : "Location photos (optional)"}
                        hint={lang === "vi" ? "3-5 ảnh cùng một nơi, nhiều góc" : "3-5 photos, same place, several angles"}
                      />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── Step 5: Style & Generate ─────────────────────────── */}
          {step === 4 && (
            <>
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-1">
                <p className="text-sm font-semibold">
                  {lang === "vi" ? "Cấu trúc sáng tạo theo thứ tự" : "Ordered creative structure"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Chủ đề → mục tiêu người xem → cấu trúc kể → cách thể hiện → kiểu nhân vật → cách đạo diễn. Chỉ bộ luật đúng chủ đề mới được kích hoạt."
                    : "Topic → audience outcome → story structure → interpretation → character medium → directing. Only the matching topic laws are activated."}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "1. Video muốn tạo thay đổi gì ở người xem?" : "1. Intended audience outcome"}
                </label>
                <Select
                  value={audienceGoal}
                  onChange={(e) => setAudienceGoal(e.target.value as AudienceGoal)}
                  options={localizedCreativeOptions(CREATIVE_GOAL_OPTIONS, lang)}
                />
                <p className="text-xs text-muted-foreground">
                  {creativeOptionDescription(CREATIVE_GOAL_OPTIONS, audienceGoal, lang)}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "2. Cấu trúc kể chuyện" : "2. Story format"}
                </label>
                <Select
                  value={storyFormat}
                  onChange={(e) => setStoryFormat(e.target.value as StoryFormat)}
                  options={localizedCreativeOptions(CREATIVE_FORMAT_OPTIONS, lang)}
                />
                <p className="text-xs text-muted-foreground">
                  {creativeOptionDescription(CREATIVE_FORMAT_OPTIONS, storyFormat, lang)}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "3. Cách chuyển ý tưởng thành hình ảnh" : "3. Visual interpretation"}
                </label>
                <Select
                  value={visualInterpretation}
                  onChange={(e) => setVisualInterpretation(e.target.value as VisualInterpretation)}
                  options={localizedCreativeOptions(CREATIVE_INTERPRETATION_OPTIONS, lang)}
                />
                <p className="text-xs text-muted-foreground">
                  {creativeOptionDescription(CREATIVE_INTERPRETATION_OPTIONS, visualInterpretation, lang)}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi"
                    ? "4. Phong cách nhân vật và thế giới video (đồng bộ)"
                    : "4. Character and video-world style (synced)"}
                </label>
                <Select
                  value={effectiveCharacterRepresentation}
                  onChange={(e) => setCharacterRepresentation(e.target.value as CharacterRepresentation)}
                  options={localizedCreativeOptions(CREATIVE_CHARACTER_OPTIONS, lang)}
                />
                <p className={`text-xs ${hasCharacterUploads && !explicitStylizedRepresentation ? "font-medium text-emerald-600" : "text-muted-foreground"}`}>
                  {hasCharacterUploads && !explicitStylizedRepresentation
                    ? lang === "vi"
                      ? "Có ảnh nhân vật và chưa chọn phong cách cách điệu: hệ thống khóa Người thật từ ảnh. Nếu chọn một trong 10 phong cách, lựa chọn đó được giữ nguyên và app sẽ yêu cầu gỡ ảnh thật trước khi dựng."
                      : "Character photos are present and no stylized medium is selected, so uploaded-person identity is locked. Choosing one of the ten styles keeps that choice and requires removing real-person references before generation."
                    : creativeOptionDescription(CREATIVE_CHARACTER_OPTIONS, effectiveCharacterRepresentation, lang)}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "5. Ngôn ngữ đạo diễn / cách quay" : "5. Directing profile / camera grammar"}
                </label>
                <CameraProfileChecklist
                  options={filteredDirectingOptions}
                  selected={directingProfiles}
                  lang={lang}
                  onChange={(profiles) => {
                    setDirectingProfiles(profiles);
                    setDirectingProfile(profiles[0] ?? "auto");
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Ví dụ: đại cảnh quân đội → Flycam; nhập vai giữa đội hình → POV; giao chiến trực diện → Hành động nhập vai/Handheld/Macro khi đã được chọn. Mỗi clip vẫn là một cú máy vật lý liên tục."
                    : "Example: army scale → Aerial; embodied formation view → POV; close combat → Immersive/Handheld/Macro when selected. Each clip remains one physically continuous take."}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "Cấu trúc mục tiêu cũ (giữ tương thích)" : "Legacy goal template (compatibility)"}
                </label>
                <Select
                  value={genre === "cooking" ? "cooking" : videoGoal}
                  onChange={(e) => setVideoGoal(e.target.value as VideoGoal)}
                  options={VIDEO_GOAL_OPTIONS[lang]}
                  disabled={genre === "cooking"}
                />
                {genre === "cooking" && (
                  <p className="text-xs text-muted-foreground">
                    {lang === "vi"
                      ? "Đã khóa theo thể loại Nấu ăn; luật Cooking không thể tràn sang thể loại khác."
                      : "Locked by the Cooking genre; this profile cannot leak into other genres."}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "Chất liệu hình ảnh / render" : "Visual treatment / render"}
                </label>
                <Select value={style} onChange={(e) => setStyle(e.target.value as StoryboardStyle)} options={STYLE_OPTIONS[lang]} />
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Chất liệu này không tự thay đổi chủ đề, cấu trúc kể hoặc bộ luật đạo diễn ở trên."
                    : "This treatment cannot change the topic, story structure or directing laws above."}
                </p>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === "vi" ? "Chế độ render nhân vật cũ (giữ tương thích)" : "Legacy character render mode (compatibility)"}
                </label>
                <Select
                  value={hasCharacterUploads ? "photo" : characterRender}
                  onChange={(e) => setCharacterRender(e.target.value as "auto" | "photo" | "stylized")}
                  options={[
                    {
                      value: "auto",
                      label: lang === "vi" ? "Tự động (theo phong cách đã chọn)" : "Auto (follow the visual style)",
                    },
                    {
                      value: "photo",
                      label: lang === "vi" ? "📷 Ảnh thật — giữ đúng mặt trong ảnh ref, cấm hoạt hình" : "📷 Photoreal — lock the real face, never cartoon",
                    },
                    {
                      value: "stylized",
                      label: lang === "vi" ? "🎨 Hoạt hình / cách điệu — không giữ mặt thật" : "🎨 Cartoon / stylized — real-face lock off",
                    },
                  ]}
                  disabled={hasCharacterUploads}
                />
                <p className="text-xs text-muted-foreground">
                  {lang === "vi"
                    ? "Trường cũ vẫn được giữ để các dữ liệu trước đây hoạt động. Khi có ảnh nhân vật, hệ thống tự khóa Ảnh thật."
                    : "This legacy field remains for older data. Character uploads automatically force Photoreal."}
                </p>
              </div>
              {/* "Số đoạn 10s" + "Số cảnh nhỏ mỗi đoạn" đã dời sang bước Bối cảnh
                  (gắn với danh sách nạp ảnh bối cảnh theo từng đoạn). */}

              <div className="rounded-lg border p-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={
                      genre === "cooking" && ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(cookingStyle)
                        ? false
                        : !characterDialogueEnabled
                          ? false
                          : forceVietnameseDialogue
                    }
                    onChange={(e) => setForceVietnameseDialogue(e.target.checked)}
                    disabled={!characterDialogueEnabled || (genre === "cooking" && ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(cookingStyle))}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span>
                    <span className="text-sm font-medium">{L("forceDialogueLabel")}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {genre === "cooking" && ["nature_asmr", "kitchen_asmr", "pov_hands"].includes(cookingStyle)
                        ? lang === "vi"
                          ? "Phong cách ASMR đã khóa: không thoại, không voice-over, không nhạc."
                          : "ASMR lock: no dialogue, voice-over or music."
                        : !characterDialogueEnabled
                          ? lang === "vi"
                            ? "Lời thoại nhân vật đang tắt: nhân vật trên hình không nói và không lip-sync."
                            : "Character dialogue is off: visible characters do not speak or lip-sync."
                        : L("forceDialogueHint")}
                    </span>
                  </span>
                </label>
              </div>

              {/* Aspect ratio — keyframes + videos (reference sheets/plates stay 16:9). v2: 16:9/9:16/1:1 */}
              <div className="space-y-2" data-aspect-menu="v2">
                <label className="text-sm font-medium">{L("aspectRatio")}</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAspectRatio("16:9")}
                    className={`rounded-lg border-2 p-3 text-center text-sm font-medium transition ${
                      aspectRatio === "16:9"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-muted text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className="mx-auto mb-1 block h-5 w-9 rounded-sm border-2 border-current" />
                    {L("aspectLandscape")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio("9:16")}
                    className={`rounded-lg border-2 p-3 text-center text-sm font-medium transition ${
                      aspectRatio === "9:16"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-muted text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className="mx-auto mb-1 block h-9 w-5 rounded-sm border-2 border-current" />
                    {L("aspectPortrait")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio("1:1")}
                    className={`rounded-lg border-2 p-3 text-center text-sm font-medium transition ${
                      aspectRatio === "1:1"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-muted text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className="mx-auto mb-1 block h-7 w-7 rounded-sm border-2 border-current" />
                    {L("aspectSquare")}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">{L("aspectRatioHint")}</p>
              </div>

              {/* Image quality selector removed — Nano Flow is text-only: images
                  are generated downstream by the AutoFlow Reel extension (free
                  nano banana in Google Flow), so paid image quality is moot. */}

              {/* Summary */}
              <div className="rounded-lg border bg-muted/50 p-4 text-sm space-y-1">
                <p className="font-medium">{L("summary")}</p>
                <p className="text-muted-foreground">
                  <strong>{segmentCount}</strong> {L("segments")} (~{segmentCount * 10}s) · <strong>{style}</strong> {L("style")} · <strong>{aspectRatio}</strong>
                  {<> · <strong>{creativeOptionLabel(CREATIVE_CHARACTER_OPTIONS, previewCharacterRepresentation, lang)}</strong></>}
                  {<> · <strong>{
                    voiceOverEnabled
                      ? characterDialogueEnabled
                        ? (lang === "vi" ? "Lời dẫn + thoại" : "Narration + dialogue")
                        : (lang === "vi" ? "Chỉ lời dẫn" : "Voice-over only")
                      : characterDialogueEnabled
                        ? (lang === "vi" ? "Chỉ thoại nhân vật" : "Character dialogue only")
                        : (lang === "vi" ? "Không lời" : "Wordless")
                  }</strong></>}
                  {anonymousNarration && <> · <strong>{lang === "vi" ? "Không tên riêng" : "No personal names"}</strong></>}
                  {characters.length > 0 && <> · {characters.length} {L("characters")}</>}
                  {products.length > 0 && <> · {products.length} {L("products")}</>}
                  {backgrounds.length > 0 && <> · {backgrounds.length} {L("locations")}</>}
                </p>
                {(characters.some((c) => c.images.length > 0) ||
                  products.some((p) => p.images.length > 0) ||
                  backgrounds.some((b) => b.images.length > 0)) && (
                  <p className="text-xs text-muted-foreground">
                    {L("refImageNote")}
                  </p>
                )}
              </div>
            </>
          )}

          {/* ── Stylised look vs real photos ─────────────────────── */}
          {representationConflict && (
            <div className="space-y-2 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
              <p className="font-medium">
                {lang === "vi"
                  ? `Bạn chọn "${creativeOptionLabel(CREATIVE_CHARACTER_OPTIONS, characterRepresentation, lang)}" nhưng nhân vật lại có ảnh người thật.`
                  : `"${creativeOptionLabel(CREATIVE_CHARACTER_OPTIONS, characterRepresentation, lang)}" is selected but the characters have real photos.`}
              </p>
              <p className="text-xs text-muted-foreground">
                {lang === "vi"
                  ? "Ảnh thật khoá đúng khuôn mặt người thật, còn kiểu cách điệu là nhân vật vẽ / 3D do AI thiết kế — hai thứ này không dùng cùng lúc được. Chọn một:"
                  : "Real photos lock an exact real face; a stylized look is an AI-designed drawn/3D character. Pick one:"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={resolveConflictWithPhotos}>
                  {lang === "vi" ? "Dùng ảnh thật (nhân vật người thật)" : "Use the photos (real people)"}
                </Button>
                <Button size="sm" variant="outline" onClick={resolveConflictWithStyle}>
                  {lang === "vi" ? "Giữ kiểu cách điệu, bỏ ảnh thật" : "Keep the stylized look, drop the photos"}
                </Button>
              </div>
            </div>
          )}

          {/* ── Error ────────────────────────────────────────────── */}
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}

          {/* ── Navigation ───────────────────────────────────────── */}
          {/* Simple layout: no step buttons while the creator is still choosing a kind of video. */}
          <div className={cn("flex justify-between pt-2", simpleUi && step === 0 && !videoKind && "hidden")}>
            <Button variant="outline" onClick={() => setStep((s) => s - 1)} disabled={step === 0} className="gap-1">
              <ChevronLeft className="h-4 w-4" /> {L("back")}
            </Button>
            {step < steps.length - 1 ? (
              <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext} className="gap-1">
                {L("next")} <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleGenerate} className="gap-2">
                <Sparkles className="h-4 w-4" />
                {L("generate")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Multi-project tabs (shell) ──────────────────────────────────────────────
// Up to 5 independent projects, each an isolated ProjectWorkspace instance.
//
//  • Data is separate per tab because React isolates each instance's state.
//  • Each tab has its own "Tạo storyboard" button (it lives inside the
//    workspace), so generating in one project never touches the others.
//  • Tabs are lazy-mounted on first open, then kept alive (hidden, not
//    unmounted) — switching tabs never loses a brief or a generated storyboard.
//  • Tab 1 mounts immediately so it still consumes any Studio/Analyzer handoff,
//    exactly like the old single-project page did.
//  • Closing a tab unmounts its workspace and discards that project — the
//    "làm xong dự án 1 → xoá → làm tiếp dự án 2" workflow.

const MAX_PROJECTS = 5;

type ProjectTab = { id: string; name: string };

function newProjectId(): string {
  return Math.random().toString(36).slice(2, 10);
}

// Smallest free "Dự án N" name, so numbers get reused after a tab is closed.
function nextProjectName(tabs: ProjectTab[]): string {
  const used = new Set(tabs.map((t) => t.name));
  let n = 1;
  while (used.has(`Dự án ${n}`)) n++;
  return `Dự án ${n}`;
}

export function GenerateClient() {
  // The first project is created once (stable id) so the initializers below
  // never index into a possibly-empty array.
  const [initialTab] = useState<ProjectTab>(() => ({
    id: newProjectId(),
    name: "Dự án 1",
  }));
  const [tabs, setTabs] = useState<ProjectTab[]>([initialTab]);
  const [activeId, setActiveId] = useState<string>(initialTab.id);
  // A workspace is created only once its tab is first opened, then kept alive.
  const [mounted, setMounted] = useState<Set<string>>(
    () => new Set([initialTab.id])
  );

  const activate = (id: string) => {
    setActiveId(id);
    setMounted((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const addProject = () => {
    if (tabs.length >= MAX_PROJECTS) return;
    const id = newProjectId();
    setTabs((prev) => [...prev, { id, name: nextProjectName(prev) }]);
    activate(id);
  };

  const renameProject = (id: string) => {
    if (typeof window === "undefined") return;
    const tab = tabs.find((t) => t.id === id);
    if (!tab) return;
    const name = window.prompt("Đổi tên dự án:", tab.name);
    if (name == null) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    setTabs((prev) =>
      prev.map((t) => (t.id === id ? { ...t, name: trimmed } : t))
    );
  };

  const closeProject = (id: string) => {
    const tab = tabs.find((t) => t.id === id);
    if (!tab) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Xoá "${tab.name}"? Toàn bộ dữ liệu và storyboard của dự án này sẽ bị xoá.`
      )
    ) {
      return;
    }
    // Never leave zero projects: closing the last tab resets it to a fresh,
    // empty project (new id → new instance → clean state).
    if (tabs.length === 1) {
      const fresh = { id: newProjectId(), name: "Dự án 1" };
      setTabs([fresh]);
      setMounted(new Set([fresh.id]));
      setActiveId(fresh.id);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === id);
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    setMounted((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (activeId === id) {
      // Fall back to the previous tab (or the first if we removed index 0).
      const fallback = remaining[Math.max(0, idx - 1)];
      if (fallback) activate(fallback.id);
    }
  };

  return (
    <div>
      {/* Tab bar — sits just under the sticky navbar. */}
      <div className="sticky top-14 z-40 -mx-4 mb-6 border-b bg-background/95 px-4 py-2 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {tabs.map((t) => {
            const active = t.id === activeId;
            return (
              <div
                key={t.id}
                onClick={() => activate(t.id)}
                onDoubleClick={() => renameProject(t.id)}
                title="Nhấp để mở • Nhấp đúp để đổi tên"
                className={cn(
                  "group flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "border-primary bg-primary/10 font-medium text-foreground"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
                )}
              >
                <Folder className="h-3.5 w-3.5 shrink-0 opacity-70" />
                <span className="max-w-[10rem] truncate">{t.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeProject(t.id);
                  }}
                  title="Xoá dự án"
                  aria-label={`Xoá ${t.name}`}
                  className="ml-0.5 rounded p-0.5 text-muted-foreground/60 hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
          {tabs.length < MAX_PROJECTS && (
            <button
              type="button"
              onClick={addProject}
              title="Thêm dự án mới"
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-dashed px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            >
              <Plus className="h-4 w-4" /> Thêm dự án
            </button>
          )}
          <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground">
            {tabs.length}/{MAX_PROJECTS} dự án
          </span>
        </div>
      </div>

      {/* Every mounted project stays in the tree; inactive ones are hidden so
          their brief + generated storyboard survive tab switches. */}
      {tabs.map((t) => (
        <div key={t.id} hidden={t.id !== activeId}>
          {mounted.has(t.id) && <ProjectWorkspace />}
        </div>
      ))}
    </div>
  );
}
