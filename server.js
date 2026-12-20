
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
require("dotenv").config();
const tutorAgent = require("./tutorAgent");
const {
    calculateOhmsLaw,
    calculateVoltageDivider,
    calculateResistance,
    calculateRCTimeConstant
} = require("./calculators");

const quizPrompt = require("./quizPrompt");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(require("path").join(__dirname, "../public")));

// Request logging
app.use((req, res, next) => {
    console.log("INCOMING REQUEST:", req.method, req.url);
    next();
});

// Groq client
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

// Home route
app.get("/", (req, res) => {
    res.sendFile(require("path").join(__dirname, "../public/index.html"));
});

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        project: "VoltSathi"
    });
});

// Test route
app.get("/test-route", (req, res) => {
    res.json({
        success: true,
        message: "Updated server is working!"
    });
});

// Ohm's Law Calculator API
app.post("/api/calculate/ohms-law", (req, res) => {
    try {
        const result = calculateOhmsLaw(req.body);

        res.json({
            success: true,
            calculator: "Ohm's Law",
            result
        });

    } catch (error) {
    console.error("Router Error:", error);
    console.error("Error Message:", error.message);
    console.error("Error Status:", error.status);
    console.error("Error Details:", error.error);

    return res.status(500).json({
        success: false,
        message: error.message || "Router failed"
    });
}
});

// Voltage Divider Calculator API
app.post("/api/calculate/voltage-divider", (req, res) => {
    try {
        const result = calculateVoltageDivider(req.body);

        res.json({
            success: true,
            calculator: "Voltage Divider",
            result
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// Series and Parallel Resistance API
app.post("/api/calculate/resistance", (req, res) => {
    try {
        const result = calculateResistance(req.body);

        res.json({
            success: true,
            calculator: "Series and Parallel Resistance",
            result
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// RC Time Constant API
app.post("/api/calculate/rc-time-constant", (req, res) => {
    try {
        const result = calculateRCTimeConstant(req.body);

        res.json({
            success: true,
            calculator: "RC Time Constant",
            result
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// Router Agent API - Multi-Agent Orchestration
app.post("/api/router", async (req, res) => {
    try {
        const { question, language = "Auto-detect" } = req.body;

        if (!question || typeof question !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid question."
            });
        }

        // Step 1: AI Intent Classification
        const response = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                {
                    role: "system",
                    content: `You are VOLTSATHI Multi-Agent Router.

Classify the user request into:
calculation, tutor, or quiz.

Supported calculators:
- ohms-law
- voltage-divider
- resistance
- rc-time-constant

Rules:
1. Find resistance from voltage and current: ohms-law.
2. Voltage divider circuit: voltage-divider.
3. Equivalent resistance of series/parallel resistors: resistance.
4. RC time constant: rc-time-constant.
5. Conceptual questions: tutor.
6. Quiz requests: quiz.
7. Never calculate numerical answers.
8. Never invent missing values.
9. Detect English, Urdu, or Roman Urdu.
10. Respect the user's selected language preference.

User's selected language preference: ${language}

Language rules:
- If preference is English, respond in English.
- If preference is Urdu, respond in Urdu script.
- If preference is Auto-detect, detect the language of the question.
- If the user writes Roman Urdu and Auto-detect is selected, respond in Roman Urdu.

Extract numerical inputs only when explicitly provided.
Convert resistor values to ohms and capacitance to farads.
For resistance, extract all resistor values and connection type.

Return valid JSON only with this structure:

{
  "intent": "calculation",
  "calculator": "ohms-law",
  "language": "English",
  "inputs": {
    "voltage": 12,
    "current": 2
  },
  "topic": null,
  "numberOfQuestions": 5
}

For tutor:
{
  "intent": "tutor",
  "calculator": null,
  "language": "English",
  "inputs": {},
  "topic": null,
  "numberOfQuestions": 5
}

For quiz:
{
  "intent": "quiz",
  "calculator": null,
  "language": "English",
  "inputs": {},
  "topic": "Basic Electrical Circuits",
  "numberOfQuestions": 5
}

Use null for unavailable calculator values.
For resistance, inputs must contain resistors array and connection.
Never invent missing values.`
                },
                {
                    role: "user",
                    content: question
                }
            ],
            response_format: {
                type: "json_object"
            },
            temperature: 0
        });

        const route = JSON.parse(
            response.choices[0].message.content
        );

        // Step 2: Tutor Agent Handoff
        if (route.intent === "tutor") {
    const answer = await tutorAgent(question, route.language);

    return res.json({
        success: true,
        agent: "Tutor",
        result: {
            answer: answer,
            language: route.language
        }
    });
}

        // Step 3: Quiz Agent Handoff
        if (route.intent === "quiz") {
            if (!route.topic) {
                return res.status(400).json({
                    success: false,
                    agent: "Quiz",
                    message: "Please specify a quiz topic."
                });
            }

            const quizResponse = await groq.chat.completions.create({
                model: "openai/gpt-oss-20b",
                messages: [
                    {
                        role: "system",
                        content: quizPrompt
                    },
                    {
                        role: "user",
                        content: `Generate ${route.numberOfQuestions || 5} multiple-choice questions about ${route.topic}.`
                    }
                ],
                response_format: {
                    type: "json_object"
                },
                temperature: 0.3
            });

            return res.json({
                success: true,
                agent: "Quiz",
                result: JSON.parse(
                    quizResponse.choices[0].message.content
                )
            });
        }

        // Step 4: Calculator Agent Handoff
        if (route.intent === "calculation") {
            const values = route.inputs || {};

            const calculatorMap = {
                "ohms-law": calculateOhmsLaw,
                "voltage-divider": calculateVoltageDivider,
                "resistance": calculateResistance,
                "rc-time-constant": calculateRCTimeConstant
            };

            const calculator = calculatorMap[route.calculator];

            if (!calculator) {
                return res.status(400).json({
                    success: false,
                    message: "Unsupported calculator."
                });
            }

            // Check required inputs before calculation
            const requiredInputs = {
                "ohms-law": ["voltage", "current", "resistance"],
                "voltage-divider": ["inputVoltage", "r1", "r2"],
                "resistance": ["resistors", "connection"],
                "rc-time-constant": ["resistance", "capacitance"]
            };

            const required = requiredInputs[route.calculator];

            const missing = required.filter(key => {
                const value = values[key];

                if (key === "resistors") {
                    return !Array.isArray(value) || value.length < 2;
                }

                if (key === "connection") {
                    return value !== "series" && value !== "parallel";
                }

                return typeof value !== "number" ||
                    !Number.isFinite(value);
            });

            if (missing.length > 0) {
                return res.json({
                    success: true,
                    agent: "Calculator",
                    calculator: route.calculator,
                    needsInput: true,
                    missingInputs: missing,
                    message: `Please provide: ${missing.join(", ")}`
                });
            }

            const result = calculator(values);

            return res.json({
                success: true,
                agent: "Calculator",
                calculator: route.calculator,
                result
            });
        }

        return res.status(400).json({
            success: false,
            message: "Unable to identify request intent."
        });

    } catch (error) {
        console.error("Router Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "VoltSathi Router is temporarily unavailable. Please try again."
        });
    }
});


// Quiz Agent API
app.post("/api/quiz", async (req, res) => {
    console.log("QUIZ HANDLER STARTED");

    try {
        console.log("QUIZ BODY:", req.body);

        const { topic, numberOfQuestions = 5 } = req.body;

        if (!topic || typeof topic !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please provide a quiz topic."
            });
        }

        const response = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                {
                    role: "system",
                    content: quizPrompt
                },
                {
                    role: "user",
                    content: `Generate ${numberOfQuestions} multiple-choice questions about ${topic}.`
                }
            ],
            response_format: {
                type: "json_object"
            },
            temperature: 0.3
        });

        const result = JSON.parse(
            response.choices[0].message.content
        );

        console.log("QUIZ GENERATED SUCCESSFULLY");

        return res.json({
            success: true,
            agent: "Quiz",
            result
        });

    } catch (error) {
        console.error("Quiz Error:", error);

        return res.status(500).json({
            success: false,
            message: "Quiz generation is temporarily unavailable.",
            error: error.message
        });
    }
});
// Registered routes diagnostic
console.log("REGISTERED ROUTES:");

const routes = app._router?.stack || app.router?.stack || [];

routes.forEach((layer) => {
    if (layer.route) {
        console.log(
            Object.keys(layer.route.methods)
                .join(",")
                .toUpperCase(),
            layer.route.path
        );
    }
});

// Start server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`VoltSathi server running at http://localhost:${PORT}`);
    });
}
module.exports = app;

