// @motive-gno/schema: versioned, strict schemas and validators. No network or wallet access.
export {isGnoAddress} from './address.ts';
export {isRealmPath} from './paths.ts';
export {parseDocument} from './document.ts';
export {manifestSchema, validateManifest, resolveManifest, matchReviewedCalls, type Manifest, type ReviewedCall} from './contracts.ts';
export {recipeSchema, validateRecipe, resolveRecipe, type Recipe} from './recipe.ts';
export const schemaVersion = 1 as const;
