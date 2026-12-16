export declare function getAvailableGames(): Promise<any[]>;
export declare function getRandomWord(difficulty: string, wordLength?: number): Promise<any>;
export declare function startGameSession(userId: string, gameId: string): Promise<{
    sessionId: any;
    gameId: any;
    wordLength: any;
    maxAttempts: any;
    entryFee: number;
    timeLimit: any;
}>;
export declare function submitGuess(userId: string, sessionId: string, guess: string): Promise<{
    status: string;
    message: string;
    word: any;
    guess?: undefined;
    result?: undefined;
    attemptsCount?: undefined;
    maxAttempts?: undefined;
    score?: undefined;
    prizeAmount?: undefined;
} | {
    guess: string;
    result: {
        letter: string;
        status: "correct" | "present" | "absent";
    }[];
    attemptsCount: any;
    maxAttempts: any;
    status: string;
    score: number;
    prizeAmount: number;
    word: any;
    message?: undefined;
}>;
export declare function getGameHistory(userId: string, page?: number, limit?: number): Promise<{
    sessions: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}>;
//# sourceMappingURL=gameService.d.ts.map