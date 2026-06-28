import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { AzureOpenAIEmbeddings } from "@langchain/openai";
import { FaissStore } from "@langchain/community/vectorstores/faiss";
import { getMarkdownFiles, originalsDir } from "./originals.js";

const embeddings = new AzureOpenAIEmbeddings({
    temperature: 0,
    azureOpenAIApiEmbeddingsDeploymentName: process.env.AZURE_OPENAI_API_EMBEDDINGS_DEPLOYMENT_NAME,
});

const documentsDir = "./documents";

const markdownFiles = await getMarkdownFiles();

if (markdownFiles.length === 0) {
    throw new Error(`geen md files gevonden`);
}

const docsPerFile = await Promise.all(
    markdownFiles.map(async (filePath) => {
        const loader = new TextLoader(filePath);
        return loader.load();
    })
);
const docs = docsPerFile.flat();

const textSplitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
const chunks = await textSplitter.splitDocuments(docs);

console.log(`Er zijn ${docs.length} documenten geladen uit ${markdownFiles.length} markdownbestanden.`);
console.log(`Er zijn ${chunks.length} chunks. De eerste chunk is:`);
console.log(chunks[0]);

const vectorStore = new FaissStore(embeddings, {});
await vectorStore.addDocuments(chunks);
console.log("vector store created!");
await vectorStore.save(documentsDir);
console.log("vector store saved!");
