module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    maxWorkers: 1,
    transformIgnorePatterns: [
        "<rootDir>/node_modules/(?!@pma\/shared)/"
    ],
    // transform: {
    //     "^.+\\.tsx?$": "ts-jest"
    // },
};
