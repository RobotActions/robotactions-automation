import DemoAppPage from './DemoAppPage';

/**
 * Drag tab: a puzzle of nine pieces (drag-l1 … drag-r3) and the nine drop
 * zones they belong in (drop-l1 … drop-r3). Completing it shows
 * "Congratulations" and a Retry button.
 */
class DragPage extends DemoAppPage {
    readonly PIECES = ['l1', 'c1', 'r1', 'l2', 'c2', 'r2', 'l3', 'c3', 'r3'];

    get screen()      { return $('~Drag-drop-screen'); }
    get resetButton() { return $('~renew'); }
    get congrats()    { return this.byText('Congratulations', { ignoreCase: true }); }
    get retryButton() { return $('~button-Retry'); }

    piece(id: string) { return $(`~drag-${id}`); }
    zone(id: string)  { return $(`~drop-${id}`); }

    /** Restarts the app first: the screen keeps its scroll position and
     *  gesture state for as long as the app runs, and every test shares it. */
    async open(): Promise<void> {
        await this.restartApp();
        await this.openTab('Drag');
        await this.screen.waitForDisplayed({ timeout: 15000 });
    }

    async dragPieceToZone(id: string): Promise<void> {
        const from = await this.centerOf(this.piece(id));
        const to = await this.centerOf(this.zone(id));
        await this.drag(from, to, 300);
    }

    /** Pieces still waiting below the board. A placed piece disappears. */
    async isPieceWaiting(id: string): Promise<boolean> {
        return this.piece(id).isDisplayed();
    }
}

export default new DragPage();
