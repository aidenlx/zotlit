export {
  getLibraries,
  getLibrariesAsync,
  getLibraryByGroupID,
  type Library,
} from "./queries/libraries";
export { type GroupIDMemo } from "./queries/libraries";
export {
  getItemsByID,
  getItemTypeByKey,
  getItemsByLibrary,
  getItemsByKey,
  getItemsByLibraryAsync,
  isChildItemFields,
  type BaseItem,
  type ChildItemFields,
  type Creator,
  type Item,
} from "./queries/items";
export {
  itemBaseFields,
  resolveVenue,
  type ItemBaseFields,
} from "./lib/zt-venue";
export {
  itemToCsl,
  type CslDate,
  type CslItemData,
  type CslName,
} from "./lib/zt-csl-item";
export {
  getAccountUserID,
  getZoteroDatabaseIdentity,
  getZoteroIdentity,
  type ZoteroDatabaseIdentity,
  type ZoteroUserIdentity,
} from "./queries/account";
export {
  NotZoteroDatabaseError,
  readDatabaseLayout,
  type DatabaseLayout,
  type LayoutGap,
  type LayoutVersions,
} from "./layout";
export {
  getSchemaVersions,
  SUPPORTED_SCHEMA_VERSIONS,
  type ZoteroSchemaVersions,
} from "./queries/schema-version";
export {
  getItemDisplayInfoByID,
  getItemDisplayRefByID,
  getItemDisplayRefsByIDs,
  getItemRefByID,
  type ItemDisplayInfo,
  type ItemRef,
} from "./queries/item-ref";
export {
  ANNOTATION_ANCHOR_KEY,
  ATTACHMENT_ANCHOR_KEY,
  formatAnnotationFragment,
  formatAnnotationSubpath,
  parseAnnotationSubpath,
  type AnnotationFileLinkAnchor,
  type ParsedAnnotationSubpath,
} from "./lib/zt-annot-anchor";
export {
  formatIndexedKey,
  isIndexedKey,
  parseIndexedKey,
  type ParsedIndexedKey,
  resolveIndexedKeyLibrary,
  resolveIndexedKeyLibraryIn,
} from "./lib/zt-key";
export { isItemKey } from "./lib/zt-item-key";
export {
  annotationOpenUri,
  attachmentOpenUri,
  itemSelectUri,
  libraryViewUri,
  parseAnnotationOpenUri,
  parseItemSelectUri,
  type AnnotationOpenUriOptions,
} from "./lib/zt-uri";
export { USER_LIBRARY_ID } from "./lib/constants";
export {
  getAnnotationsByKey,
  getAnnotationParentKeys,
  getAnnotationsByParent,
} from "./queries/annotations";
export {
  getAttachmentByItemId,
  getAttachmentPage,
  getAttachmentByKey,
  getAttachmentsByKey,
  getAttachmentsByParents,
  type AttachmentWithParentKey,
} from "./queries/attachments";
export {
  getChildNotesByParentIDs,
  getNoteByKey,
  getNotesByKey,
  getNoteRefsByItemIDs,
  type ChildNote,
  type Note,
  type NoteRef,
} from "./queries/notes";
export {
  getCitekeyByItemKey,
  getCitekeyWindow,
  getLastItemID,
  getCitekeysByLibrary,
  getItemIDByCitekey,
  type LibraryCitekey,
  type CitekeyRow,
} from "./queries/citekey";
export {
  getAllTagNames,
  getLibraryTagNames,
  resolveItemTags,
  type TagMemo,
} from "./queries/tags";
export { getRelatedKeysByItemID } from "./queries/item-relations";
export {
  CollectionCache,
  toTemplateCollection,
  type TemplateCollection,
} from "./lib/zt-collection";
export {
  getCollectionIDsByItem,
  getCollectionNodesByLibrary,
  type CollectionNode,
} from "./queries/collections";
export {
  getAttachmentAnnotationCount,
  getAnnotViewAttachments,
  type AnnotViewAttachment,
} from "./queries/annot-view";
export {
  type ItemTag,
  type TagType,
  type TemplateTag,
  tagTypeToName,
} from "./lib/zt-tag";
export { type Attachment, linkModeToName } from "./lib/zt-attach";
export {
  type CreatorFieldMode,
  creatorFieldModeToName,
} from "./lib/zt-creator";
export {
  getCollectionIDByKey,
  getIndexedItemIDsByCollection,
  getNoteItemIDsByCollection,
  getNoteItemIDsByLibrary,
} from "./queries/batch-scope";
export {
  getIndexedItemIDsByLibrary,
  getIndexedItemRowsRange,
  getIndexedItemsByID,
  getIndexedItemCount,
  getIndexSignatureRange,
  getItemIDBounds,
  sumSignatureRanges,
  type IndexedCreator,
  type IndexedItem,
  type IndexedItemScanRow,
  type IndexSignature,
} from "./queries/index-items";
export {
  formatItemDate,
  parseItemDate,
  parseOriginalDate,
  type ItemDate,
} from "./lib/zt-date";
export { parseItemExtra, type ExtraLine, type ItemExtra } from "./lib/zt-extra";
export { isPageNumber } from "./lib/zt-page-label";
export {
  annotationHasCacheImage,
  annotationTypeToName,
  type Annotation,
  type AnnotationType,
  type ResolvedAnnotationTypeName,
} from "./lib/zt-annot";
export { type AnnotationPositionRaw } from "@drizzle/schema";
export {
  parseAnnotationPosition,
  type AnnotationPosition,
  type PdfInkPosition,
  type PdfRectsPosition,
  type PdfTextPosition,
} from "./lib/zt-annot-pos";
export {
  withAnnotationCitation,
  type AnnotationTemplateContext,
  type TemplateAnnotation,
} from "./lib/context/zt-template-annot";
export {
  creatorTypePriority,
  type FallibleTemplateLink,
  type TemplateAuthorData,
  type TemplateFilenameItemData,
  type TemplateItemData,
  type TemplateLink,
  type TemplateParentItemData,
} from "./lib/context/zt-template-item";
export {
  CITATION_VARIANTS,
  citekeysToCiteTemplateData,
  DEFAULT_CITATION_VARIANT,
  DEFAULT_LOCATOR_LABEL_SHORT,
  isCitationVariant,
  narrowBaseDataToCiteItemData,
  resolveCitedItem,
  type CitationTemplateData,
  type CitationVariant,
  type CiteRef,
  type ResolvedCiteRef,
  type TemplateCiteItemData,
} from "./lib/context/zt-template-cite";
export { attachmentToTemplateData } from "./lib/context/zt-template-attach";
export {
  annotationColorToName,
  annotationColorsForName,
  type AnnotationColorName,
  highlightColorToName,
  textColorToName,
} from "./lib/zt-color";
export {
  createLanguageLookup,
  parseItemLanguage,
  type ItemLanguage,
  type LanguageNameLookup,
} from "./lib/zt-lang";
export {
  parseAnnotationData,
  parseCitationData,
  parseEmbeddedCitationItems,
  parseEmbeddedCitationSnapshot,
  type AnnotationInfo,
  type CitationInfo,
  type CitationItem,
  type ZoteroRef,
} from "./lib/zt-note-mark";
export {
  buildFilenameContext,
  zoteroNoteLink,
  type NoteTemplateContext,
  type TemplateNoteLink,
} from "./lib/context/zt-template-note";
export {
  buildAnnotationParents,
  buildAnnotationsTemplateData,
  buildNoteContextFromSource,
  fetchAnnotationSources,
  fetchAnnotationsTemplateData,
  fetchAttachmentSources,
  fetchNoteContext,
  fetchItemFacets,
  fetchNoteSource,
  type AnnotationParent,
  type AnnotationResolvers,
  type AnnotationSources,
  type ItemFacets,
  type NoteResolvers,
  type NoteSource,
} from "./lib/context/note-context";
export {
  CONTRACT_ROOTS,
  CONTRACT_VERSION,
  TEMPLATE_SLOT_ROOTS,
  templateSlotsForRoot,
  type ContractRoot,
  type TemplateSlot,
} from "./contract/roots";
