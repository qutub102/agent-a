import type OpenAI from 'openai';
import type { ChatHistoryMessage } from '../types/apm.js';
export declare const GUARDRAIL_REFUSALS: {
    readonly OFF_TOPIC: "I'm the APM Portfolio Assistant, so I can only answer questions related to your Application Portfolio Management (APM) data—such as applications, ownership, criticality, technology stacks, implementation partners, completeness, documents, and verifications.";
    readonly CODE_REQUEST: "I'm designed strictly to help with Application Portfolio Management (APM) data and insights. I cannot write, generate, debug, or provide programming code or scripts.";
    readonly DB_MUTATION: 'For security reasons, I have strictly read-only access to the APM database. I cannot create, update, modify, delete, or alter any records or database tables.';
};
export type GuardrailCategory = 'OFF_TOPIC' | 'CODE_REQUEST' | 'DB_MUTATION' | 'ALLOW_APM';
export type GuardrailResult = {
    allowed: true;
    category?: 'ALLOW_APM';
} | {
    allowed: false;
    category: Exclude<GuardrailCategory, 'ALLOW_APM'>;
    message: string;
};
/**
 * Fast deterministic pre-check for obvious DB manipulation or code-generation requests.
 */
export declare function runDeterministicInputGuardrail(message: string): GuardrailResult;
export interface ScopeClassifierClient {
    chat: {
        completions: {
            create: OpenAI['chat']['completions']['create'];
        };
    };
}
export interface ClassifyScopeParams {
    client: ScopeClassifierClient;
    model: string;
    message: string;
    history?: ChatHistoryMessage[];
}
/**
 * Uses the LLM at temperature 0 to strictly classify whether the user's request
 * is within the APM domain, or is off-topic / general knowledge / code / DB mutation.
 */
export declare function classifyRequestScope({ client, model, message, history, }: ClassifyScopeParams): Promise<GuardrailResult>;
