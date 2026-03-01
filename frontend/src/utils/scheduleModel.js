// Base Construction Schedule Model
export const baseSchedule = [
    {
        id: "foundation",
        name: "Foundation Pour",
        duration: 10, // days
        weatherSensitive: true,
        craneRequired: false,
        dependsOn: null
    },
    {
        id: "steel",
        name: "Steel Reinforcement",
        duration: 7,
        weatherSensitive: false,
        craneRequired: false,
        dependsOn: "foundation"
    },
    {
        id: "structure",
        name: "Superstructure Frame",
        duration: 20,
        weatherSensitive: true,
        craneRequired: true,
        dependsOn: "steel"
    }
];

export function recalculateSchedule(sensorData, schedule) {
    const { windSpeed, rainProbability, curingTemp } = sensorData;
    let totalDuration = 0;

    const updatedSchedule = schedule.map(task => {
        let delay = 0;

        // Rule 1: Rain Impact (Concrete Work)
        if (task.weatherSensitive && rainProbability > 60) {
            delay += 2;
        }

        // Rule 2: Crane Downtime (Wind)
        if (task.craneRequired && windSpeed > 45) {
            delay += 1;
        }

        // Rule 3: Low Temperature (Curing Slowdown)
        if (task.id === "foundation" && curingTemp < 10) {
            delay += 3;
        }

        const adjustedDuration = task.duration + delay;
        totalDuration += adjustedDuration;

        return {
            ...task,
            delay,
            adjustedDuration
        };
    });

    return {
        updatedSchedule,
        totalDuration
    };
}
