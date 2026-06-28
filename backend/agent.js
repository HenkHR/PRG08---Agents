import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph";
import { AzureChatOpenAI } from "@langchain/openai";
import { tools, getLastRetrievedSources } from "./tools.js";
import { systemPrompt } from "./systemPrompt.js";
import * as z from "zod";

const checkpointer = new MemorySaver();
const model = new AzureChatOpenAI({ temperature: 0.2 });

const myToolResponse = z.object({
    message: z.string().describe("Het antwoord aan de gebruiker"),
    toolsUsed: z
        .array(z.string())
        .describe("Lijst met namen van gebruikte tools, zonder het woord function"),
});

const agent = createAgent({
    model,
    tools,
    responseFormat: myToolResponse,
    checkpointer,
    systemPrompt,
});

export async function callAgent(threadId, prompt) {
    const result = await agent.invoke(
        {
            messages: [{ role: "user", content: prompt }],
        },
        {
            configurable: {
                thread_id: threadId,
            },
        }
    );

    return {
        message: result.structuredResponse.message,
        toolsUsed: result.structuredResponse.toolsUsed,
        documentsUsed: getLastRetrievedSources(),
    };
}
