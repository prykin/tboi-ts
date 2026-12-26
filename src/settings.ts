/**
 * Settings of the port, the page before the game (start.ts) has a switch for each. The game reads them wherever they count, so they can change
 * at any time. With all of them off the game does exactly what the SWF does, mistakes included. ORIGINAL-BUGS.md lists the mistakes and tells which
 * of the first two settings repairs which of them.
 */
export const settings = {
    /** Repairs the mistakes of the original that only change what is seen or heard, or nothing that anybody would notice. */
    fixBugs: false,
    /**
     * Repairs the mistakes of the original that change how the game plays: who comes and how he moves and attacks, which items there are, what
     * a character can do, how a floor is laid out. The code tells what was meant, but the game was never played that way.
     */
    questionableFixes: false,
    /**
     * Comforts that the original never had and that are no repairs: the window about something new does not stop the game (unlock.ts),
     * comforts.ts has those in the rooms, seed.ts the seed of the run, stats.ts the numbers beside the game, resume.ts goes on with a run
     * after the page was closed.
     */
    qualityOfLife: false,
};
