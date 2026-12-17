export declare function getAvailableGames(): Promise<any[]>;
export declare function getRandomWord(difficulty: string, wordLength?: number): Promise<any>;
export declare function startGameSession(userId: string, gameId: string): Promise<{
    sessionId: any;
    gameId: any;
    totalWords: any;
    currentWord: number;
    correctCount: number;
    timePerWord: any;
    entryFee: number;
    word: {
        letters: any;
        missingIndex: number;
        options: string[];
        length: any;
    };
}>;
export declare function submitGuess(userId: string, sessionId: string, guess: string): Promise<any>;
export declare function getGameHistory(userId: string, page?: number, limit?: number): Promise<{
    sessions: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}>;
//# sourceMappingURL=gameService.d.ts.map