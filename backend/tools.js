import { tool } from "langchain";
import { AzureOpenAIEmbeddings } from "@langchain/openai";
import { FaissStore } from "@langchain/community/vectorstores/faiss";

const DEFAULT_CITY = "Rotterdam";
const ROTTERDAM_COORDS = [4.47917, 51.9225];

const embeddings = new AzureOpenAIEmbeddings({
    temperature: 0,
    azureOpenAIApiEmbeddingsDeploymentName: process.env.AZURE_OPENAI_API_EMBEDDINGS_DEPLOYMENT_NAME,
});

let vectorStore = null;
try {
    vectorStore = await FaissStore.load("./documents", embeddings);
    console.log("vector store loaded!");
} catch (error) {
    console.warn(
        "Kon vector store niet laden (run npm run save?)",
        error.message
    );
}

let lastRetrievedSources = [];

export function getLastRetrievedSources() {
    return [...lastRetrievedSources];
}

export const demo = tool(
    () => {
        console.log("demo tool wordt uitgevoerd");
        return "Demo werkt";
    },
    {
        name: "demo",
        description: "Eenvoudige demo-tool om te testen of tool aanroepen werken.",
        schema: {
            type: "object",
            properties: {},
        },
    }
);

export const retrieve = tool(
    async ({ query }) => {
        console.log("document store doorzoeken");

        const relevantDocs = await vectorStore.similaritySearch(query, 4);
        lastRetrievedSources = relevantDocs.map((doc) => doc.metadata?.source);

        const context = relevantDocs.map((doc) => doc.pageContent).join("\n\n");
        console.log(`info opgehaald uit: ${lastRetrievedSources.join(", ") || "geen bronnen"}`);
        return context;
    },
    {
        name: "retrieve",
        description:
            "Doorzoek trainingsdocumenten (trainingsplannen, warming-up, cooling-down, weertips, hersteladvies).",
        schema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Zoekterm of vraag over hardlooptraining",
                },
            },
            required: ["query"],
        },
    }
);

export const get_weather = tool(
    async ({ city }) => {
        const location = city?.trim() || DEFAULT_CITY;
        console.log(`weer ophalen voor ${location}`);

        const apiKey = process.env.MY_WEATHER_KEY;

        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location)}&appid=${apiKey}&units=metric&lang=nl`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.weather) {
            return `Het is ${data.weather[0].description} en ${Math.round(data.main.temp)}°C in ${location}.`;
        }

        return `Sorry, ik kon het weer voor ${location} niet ophalen.`;
    },
    {
        name: "get_weather",
        description:
            "Haal het actuele weer op voor een stad. Standaard Rotterdam als geen stad is opgegeven.",
        schema: {
            type: "object",
            properties: {
                city: {
                    type: "string",
                    description: "Naam van de stad (optioneel, standaard Rotterdam)",
                },
            },
        },
    }
);

async function geocodeLocation(text, apiKey) {
    const url = `https://api.openrouteservice.org/geocode/search?text=${encodeURIComponent(text)}&size=1`;
    const response = await fetch(url, {
        headers: { Authorization: apiKey },
    });
    const data = await response.json();

    const feature = data.features?.[0];
    if (!feature) {
        throw new Error(`Locatie niet gevonden: ${text}`);
    }

    return {
        coords: feature.geometry.coordinates,
        label: feature.properties.label || text,
    };
}

function formatDuration(seconds) {
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) {
        return `${minutes} minuten`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0
        ? `${hours} uur en ${remainingMinutes} minuten`
        : `${hours} uur`;
}

function formatDistance(meters) {
    const km = meters / 1000;
    return km >= 1 ? `${km.toFixed(1)} km` : `${Math.round(meters)} meter`;
}

export const plan_route = tool(
    async ({ destination, start }) => {
        const startLocation = start?.trim() || DEFAULT_CITY;
        console.log(`route plannen van ${startLocation} naar ${destination}`);

        if (!destination?.trim()) {
            return "Geef een bestemming op om een looproute te plannen.";
        }

        const apiKey = process.env.OPENROUTESERVICE_API_KEY;

        try {
            const startCoords = start?.trim()
                ? (await geocodeLocation(startLocation, apiKey)).coords
                : ROTTERDAM_COORDS;
            const end = await geocodeLocation(destination.trim(), apiKey);

            const response = await fetch(
                "https://api.openrouteservice.org/v2/directions/foot-walking",
                {
                    method: "POST",
                    headers: {
                        Authorization: apiKey,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        coordinates: [startCoords, end.coords],
                        language: "nl",
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                const message = data.error?.message || response.statusText;
                console.error(`route plannen mislukt: ${message}`);
                return `Sorry, ik kon geen route plannen: ${message}`;
            }

            const summary = data.routes?.[0]?.summary;
            if (!summary) {
                return "Sorry, er kon geen looproute worden berekend.";
            }

            const distance = formatDistance(summary.distance);
            const duration = formatDuration(summary.duration);
            const startLabel = start?.trim() ? startLocation : DEFAULT_CITY;

            return `Looproute van ${startLabel} naar ${end.label}: ${distance}, geschatte looptijd ${duration}.`;
        } catch (error) {
            console.error(`route plannen mislukt: ${error.message}`);
            return `Sorry, ik kon geen route plannen: ${error.message}`;
        }
    },
    {
        name: "plan_route",
        description:
            "Plan een wandel-/looproute tussen twee punten. Standaard startpunt Rotterdam. Geeft afstand en geschatte looptijd terug.",
        schema: {
            type: "object",
            properties: {
                destination: {
                    type: "string",
                    description: "Bestemming als tekst (bijv. 'Kralingse Bos' of 'Amsterdam Centraal')",
                },
                start: {
                    type: "string",
                    description:
                        "Startpunt als tekst (optioneel, standaard Rotterdam)",
                },
            },
            required: ["destination"],
        },
    }
);

export const tools = [demo, retrieve, get_weather, plan_route];
