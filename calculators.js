// ==========================================
// VOLTSATHI - DETERMINISTIC CALCULATORS
// Every number comes from a formula. Every result has steps.
// All inputs are in base SI units: volts, amps, ohms, farads.
// ==========================================

const PREFIXES = [
    [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"]
];

// 0.0272727 A -> "27.3 mA"
function eng(value, unit) {
    if (value === 0) return `0 ${unit}`;
    const abs = Math.abs(value);
    let chosen = PREFIXES[PREFIXES.length - 1];
    for (const p of PREFIXES) {
        if (abs >= p[0] * 0.9995) { chosen = p; break; }
    }
    return `${Number((value / chosen[0]).toPrecision(3))} ${chosen[1]}${unit}`;
}

// plain number for steps (no rounding noise)
function fmt(n) {
    return String(Number(Number(n).toPrecision(6)));
}

function toNum(v) {
    if (v === undefined || v === null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
}

// ==========================================
// 1. OHM'S LAW + POWER (give exactly two of V, I, R)
// ==========================================

function calculateOhmsLaw(values = {}) {
    let voltage = toNum(values.voltage);
    let current = toNum(values.current);
    let resistance = toNum(values.resistance);

    const provided = [voltage, current, resistance].filter(v => v !== undefined);

    if (provided.length !== 2) {
        throw new Error("Please provide exactly two values: voltage, current, or resistance.");
    }
    if (provided.some(v => v < 0)) {
        throw new Error("Values cannot be negative.");
    }

    const steps = [];

    if (voltage !== undefined && current !== undefined) {
        if (current === 0) throw new Error("Current cannot be zero.");
        resistance = voltage / current;
        steps.push(`R = V / I = ${fmt(voltage)} / ${fmt(current)} = ${eng(resistance, "Ω")}`);
    } else if (voltage !== undefined && resistance !== undefined) {
        if (resistance === 0) throw new Error("Resistance cannot be zero.");
        current = voltage / resistance;
        steps.push(`I = V / R = ${fmt(voltage)} / ${fmt(resistance)} = ${eng(current, "A")}`);
    } else {
        voltage = current * resistance;
        steps.push(`V = I × R = ${fmt(current)} × ${fmt(resistance)} = ${eng(voltage, "V")}`);
    }

    const power = voltage * current;
    steps.push(`P = V × I = ${fmt(voltage)} × ${fmt(current)} = ${eng(power, "W")}`);

    return {
        voltage, current, resistance, power,
        steps,
        answer: `V = ${eng(voltage, "V")}, I = ${eng(current, "A")}, R = ${eng(resistance, "Ω")}, P = ${eng(power, "W")}`
    };
}

// ==========================================
// 2. VOLTAGE DIVIDER
// ==========================================

function calculateVoltageDivider({ inputVoltage, r1, r2 } = {}) {
    inputVoltage = Number(inputVoltage);
    r1 = Number(r1);
    r2 = Number(r2);

    if (
        !Number.isFinite(inputVoltage) || !Number.isFinite(r1) || !Number.isFinite(r2) ||
        inputVoltage < 0 || r1 <= 0 || r2 <= 0
    ) {
        throw new Error("Please provide a valid input voltage and positive resistor values.");
    }

    const outputVoltage = (inputVoltage * r2) / (r1 + r2);

    return {
        inputVoltage, r1, r2, outputVoltage,
        steps: [
            "Vout = Vin × R2 / (R1 + R2)",
            `Vout = ${fmt(inputVoltage)} × ${fmt(r2)} / (${fmt(r1)} + ${fmt(r2)})`,
            `Vout = ${eng(outputVoltage, "V")}`
        ],
        answer: `Vout = ${eng(outputVoltage, "V")}`
    };
}

// ==========================================
// 3. SERIES / PARALLEL RESISTANCE
// ==========================================

function calculateResistance({ resistors, connection } = {}) {
    if (
        !Array.isArray(resistors) || resistors.length < 2 ||
        !resistors.every(r => Number.isFinite(Number(r)) && Number(r) > 0)
    ) {
        throw new Error("Please provide at least two positive resistor values.");
    }

    resistors = resistors.map(Number);
    const list = resistors.map(fmt);

    if (connection === "series") {
        const totalResistance = resistors.reduce((s, r) => s + r, 0);
        return {
            resistors, connection, totalResistance,
            steps: [
                "Series: Req = R1 + R2 + ...",
                `Req = ${list.join(" + ")}`,
                `Req = ${eng(totalResistance, "Ω")}`
            ],
            answer: `Req = ${eng(totalResistance, "Ω")}`
        };
    }

    if (connection === "parallel") {
        const totalResistance = 1 / resistors.reduce((s, r) => s + 1 / r, 0);
        return {
            resistors, connection, totalResistance,
            steps: [
                "Parallel: 1/Req = 1/R1 + 1/R2 + ...",
                `1/Req = ${list.map(r => `1/${r}`).join(" + ")}`,
                `Req = ${eng(totalResistance, "Ω")}`
            ],
            answer: `Req = ${eng(totalResistance, "Ω")}`
        };
    }

    throw new Error("Connection must be series or parallel.");
}

// ==========================================
// 4. RC TIME CONSTANT
// ==========================================

function calculateRCTimeConstant({ resistance, capacitance } = {}) {
    resistance = Number(resistance);
    capacitance = Number(capacitance);

    if (
        !Number.isFinite(resistance) || !Number.isFinite(capacitance) ||
        resistance <= 0 || capacitance <= 0
    ) {
        throw new Error("Resistance and capacitance must be positive numbers.");
    }

    const timeConstant = resistance * capacitance;

    return {
        resistance, capacitance, timeConstant,
        steps: [
            "τ = R × C",
            `τ = ${fmt(resistance)} Ω × ${fmt(capacitance)} F`,
            `τ = ${eng(timeConstant, "s")}`,
            `After 1τ the capacitor is ~63% charged; after 5τ (${eng(5 * timeConstant, "s")}) it is almost full.`
        ],
        answer: `τ = ${eng(timeConstant, "s")}`
    };
}

module.exports = {
    calculateOhmsLaw,
    calculateVoltageDivider,
    calculateResistance,
    calculateRCTimeConstant
};