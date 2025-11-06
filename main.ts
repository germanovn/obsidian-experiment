import { Plugin } from 'obsidian';

// Remember to rename these classes and interfaces!

interface ObsidianExperimentPluginSettings {
	mySetting: string;
}

const DEFAULT_SETTINGS: ObsidianExperimentPluginSettings = {
	mySetting: 'default'
}

export default class ObsidianExperimentPlugin extends Plugin {
	settings: ObsidianExperimentPluginSettings;

	async onload() {
		await this.loadSettings();

		// Регистрируем постпроцессор blackImage
		this.registerMarkdownPostProcessor((el, ctx) => {
			const observer = new MutationObserver((mutations) => {
				for (const mutation of mutations) {
					mutation.addedNodes.forEach((node) => {
						if (node.nodeType === Node.ELEMENT_NODE) {
							const element = node as HTMLElement;
							if (element.tagName === "IMG") {
								wrapImage(element as HTMLImageElement);
							}
							const imgList = element.querySelectorAll?.("img") || [];
							imgList.forEach(img => wrapImage(img));
						}
					});
				}
			});

			// Обработать уже существующие изображения
			const images = el.querySelectorAll("img");
			images.forEach(img => wrapImage(img));

			// Наблюдаем за новыми изображениями
			observer.observe(el, { childList: true, subtree: true });

			// Очистка
			const component = new (class {
				load() {}
				onload() {}
				unload() {}
				onunload() {
					observer.disconnect();
				}
			})();

			ctx.addChild(component);
		});
	}

	onunload() {}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

const wrapImage = (img: HTMLImageElement) => {
	if (img.parentElement?.classList.contains("black-image-wrapper")) {
		return;
	}

	const parent = img.parentElement;
	if (!parent) return;

	const width = img.width || img.getAttribute("width") || img.naturalWidth || 200;
	const height = img.height || img.getAttribute("height") || img.naturalHeight || 150;

	const wrapper = document.createElement("div");
	wrapper.className = "black-image-wrapper";
	wrapper.style.cssText = `
		position: relative;
		display: inline-block;
		width: ${width}px;
		height: ${height}px;
		vertical-align: bottom;
	`;

	const placeholder = document.createElement("div");
	placeholder.className = "black-image-placeholder";
	placeholder.style.cssText = `
		position: absolute;
		top: 0; left: 0;
		width: 100%; height: 100%;
		background-color: #1e1e1e;
		z-index: 1;
		pointer-events: auto;
		transition: opacity 0.4s ease;
		opacity: 1;
		box-shadow: 0px 0px 0px 1px #00000080;
	`;

	placeholder.addEventListener("mouseenter", () => {
		placeholder.style.opacity = "0";
	});
	placeholder.addEventListener("mouseleave", () => {
		placeholder.style.opacity = "1";
	});

	// 🔥 Сначала вставляем wrapper на место img (пока img ещё в parent)
	parent.replaceChild(wrapper, img);

	// 🔥 Теперь безопасно добавляем img внутрь wrapper
	wrapper.appendChild(img);
	wrapper.appendChild(placeholder);

	// Настройка стилей img
	img.style.cssText = `
		position: absolute;
		top: 0; left: 0;
		width: 100%; height: 100%;
		object-fit: contain;
		z-index: 0;
		pointer-events: none;
	`;
}
