/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as _functions from "../_functions.js";
import type * as auth from "../auth.js";
import type * as claimAI from "../claimAI.js";
import type * as claimAINode from "../claimAINode.js";
import type * as claims from "../claims.js";
import type * as documentProcessor from "../documentProcessor.js";
import type * as documents from "../documents.js";
import type * as documentsNode from "../documentsNode.js";
import type * as http from "../http.js";
import type * as users from "../users.js";
import type * as utils_ai from "../utils/ai.js";
import type * as utils_error from "../utils/error.js";
import type * as utils_maxim from "../utils/maxim.js";
import type * as utils_retry from "../utils/retry.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  _functions: typeof _functions;
  auth: typeof auth;
  claimAI: typeof claimAI;
  claimAINode: typeof claimAINode;
  claims: typeof claims;
  documentProcessor: typeof documentProcessor;
  documents: typeof documents;
  documentsNode: typeof documentsNode;
  http: typeof http;
  users: typeof users;
  "utils/ai": typeof utils_ai;
  "utils/error": typeof utils_error;
  "utils/maxim": typeof utils_maxim;
  "utils/retry": typeof utils_retry;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
