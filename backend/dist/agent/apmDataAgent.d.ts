import type { AgentResult, AuthenticatedUser, ChatHistoryMessage } from '../types/apm.js';
export interface RunApmAgentParams {
    user: AuthenticatedUser;
    message: string;
    history?: ChatHistoryMessage[];
}
export declare function runApmAgent({ user, message, history, }: RunApmAgentParams): Promise<AgentResult>;
