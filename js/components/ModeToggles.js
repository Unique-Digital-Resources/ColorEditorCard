export default class ModeToggles {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.mode = options.mode || "WheelTriangle";
        this.onmodechange = options.onmodechange || (() => {});
        this.render();
    }

    render() {
        this.container.className = 'mode-toggles';
        this.container.innerHTML = `
            <button class="mode-btn active" data-mode="WheelTriangle" title="Triangle"><span class="mdi mdi-triangle-outline"></span></button>
            <button class="mode-btn" data-mode="WheelSquare" title="Square"><span class="mdi mdi-square-outline"></span></button>
            <button class="mode-btn" data-mode="Circle" title="Circle"><span class="mdi mdi-circle-outline"></span></button>
            <button class="mode-btn" data-mode="Ranges" title="Ranges"><span class="mdi mdi-tune"></span></button>
        `;
        this.bindEvents();
    }

    bindEvents() {
        this.container.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                if (mode) {
                    this.setMode(mode);
                }
            });
        });
    }

    setMode(mode) {
        this.mode = mode;
        this.onmodechange(mode);
        this.setModeUI(mode);
    }

    setModeUI(mode) {
        // Update UI state ONLY. Used by parent to avoid event loops.
        this.mode = mode;
        this.container.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });
    }
}