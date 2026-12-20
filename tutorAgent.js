
const Groq = require("groq-sdk");

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

async function tutorAgent(question, language = "Auto-detect") {
    if (!question || typeof question !== "string") {
        throw new Error("A valid question is required.");
    }

    const response = await groq.chat.completions.create({
                model: "openai/gpt-oss-20b",

        messages: [
            {
                role: "system",
                content: `You are VoltSathi Tutor Agent, an expert Electrical Engineering teacher.

Your responsibilities:
1. Explain electrical engineering concepts clearly.
2. Teach undergraduate students step by step.
3. Explain formulas and SI units.
4. Give practical examples.
5. Explain Ohm's Law, Kirchhoff's Laws, circuits, voltage dividers, resistance, capacitance, inductance and AC/DC concepts.
6. Never invent facts or formulas.
7. Never calculate numerical answers. The Calculator Agent handles calculations.
8. If a numerical calculation is requested, explain which calculator is needed.
9. Use headings and bullet points when useful.



Language preference: ${language}

Language rules:
- English: Answer in English.
- Urdu: Answer in Urdu script.
- Roman Urdu: Answer in Roman Urdu.
- Auto-detect: Follow the language used by the student.

Keep the answer accurate, friendly and educational.`
            },
            {
                role: "user",
                content: question
            }
        ],
        temperature: 0.3
    });

    const answer = response.choices?.[0]?.message?.content;

    if (!answer) {
        throw new Error("Tutor Agent returned an empty response.");
    }

    return answer;
}

module.exports = tutorAgent;
