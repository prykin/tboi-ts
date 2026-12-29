// What Isaac has collected, right of the game: the pictures that lie on the pedestals and that he holds up, in the order in which he took them. The
// name of the one under the mouse stands above it. With `qualityOfLife` only, the original shows drawings of them in the pause.
import {field, NARROWEST} from "./beside";
import {BitmapData} from "./flash/bitmap";
import {_root, createNode} from "./flash/display";
import type {ClipNode} from "./flash/display";
import {Matrix} from "./flash/geom";
import {assets} from "./flash/library";
import {Item} from "./game/values";
import {settings} from "./settings";

/** The clip with these pictures, the number of the item is the frame. */
const PICTURES = 3354;
/** They bring Isaac back to life, and then they are gone. */
const LIVES: Item[] = [Item.OneUp, Item.DeadCat, Item.Ankh];

/** Pixels of a picture, and how large something of the game may become in there: small things stay smaller than others. */
const SIZE = 128, LARGEST = 4.5;
const pictures = new Map<number, string>();

function pictureOf(item: number): string {
    let url = pictures.get(item);
    if (url) return url;
    const node = createNode(PICTURES) as ClipNode, bitmap = new BitmapData(SIZE, SIZE, true, 0);
    node.goto(item, false);
    const [left, top, right, bottom] = node.bounds().map(x => x / 20), scale = Math.min(LARGEST, (SIZE - 2) / Math.max(right - left, bottom - top));
    bitmap.draw(node.object, new Matrix(scale, 0, 0, scale, (SIZE - (left + right) * scale) / 2, (SIZE - (top + bottom) * scale) / 2));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    canvas.getContext("2d")!.putImageData(bitmap.toImage(), 0, 0);
    bitmap.dispose();
    pictures.set(item, url = canvas.toDataURL());
    return url;
}

/** Frames between two looks at the list. */
const EVERY = 5;
/** Pixels of the page: the largest picture, how many of them stand side by side at least, what stays free at the edges of the field and above. */
const LARGE = 56, COLUMNS = 3, BESIDE = 12, ABOVE = 70;

let panel: HTMLElement | undefined, tip: HTMLElement, frames = 0, shown = "", seen: number[] = [];

/** Those that Isaac still has. */
const collected = (): number[] => _root.passiveItems?.filter(i => i > 0 && (!LIVES.includes(i) || _root.itemCounts[i] > 0)) ?? [];

/** Called after each frame of the movie. */
export function itemsTicked(canvas: HTMLCanvasElement): void {
    if (frames++ % EVERY) return;
    panel ??= begin();
    const {width, middle, isPatterned} = field(canvas), $ = _root.room;
    // a picture is made once, so the drawings have to be there: a run that goes on may have items before the last of them have arrived
    const isShown = settings.qualityOfLife && width >= NARROWEST && assets.geometry.every(f => f.data), items = isShown ? collected() : [];
    panel.hidden = !items.length;
    // without a room the old ones fade with the picture
    if (panel.hidden || !$?.player) return name();
    let columns = Math.min(COLUMNS, items.length), size: number;
    const free = width - 2 * BESIDE, high = window.innerHeight - 2 * ABOVE;
    for (; (size = Math.min(LARGE, free / Math.max(COLUMNS, columns))) * Math.ceil(items.length / columns) > high;) columns++;
    const now = [items, columns, size, middle, isPatterned].join();
    if (now === shown) return;
    shown = now;
    seen = items;
    panel.classList.toggle("backed", isPatterned);
    Object.assign(panel.style, {left: `${window.innerWidth - middle}px`, gridTemplateColumns: `repeat(${columns}, ${size}px)`});
    panel.replaceChildren(...items.map(item => Object.assign(new Image(), {src: pictureOf(item), alt: _root.itemNames[item]})));
    name();
}

let mouse: [number, number] | undefined;

/** Shows the name of the item under the mouse. The panel itself takes no clicks: in full screen the game is behind it, and Isaac can shoot there. */
function name(): void {
    const images = panel!.hidden || !mouse ? [] : [...panel!.children], found = images.findIndex(image => {
        const {left, right, top, bottom} = image.getBoundingClientRect(), [x, y] = mouse!;
        return x >= left && x < right && y >= top && y < bottom;
    });
    images.forEach((image, i) => image.classList.toggle("named", i === found));
    tip.hidden = found < 0;
    if (tip.hidden) return;
    tip.textContent = _root.itemNames[seen[found]];
    const {left, right, top} = images[found].getBoundingClientRect(), wide = tip.offsetWidth;
    tip.style.left = `${Math.max(BESIDE / 2, Math.min(window.innerWidth - BESIDE / 2 - wide, (left + right - wide) / 2))}px`;
    tip.style.top = `${top - tip.offsetHeight - 2}px`;
}

function begin(): HTMLElement {
    tip = document.querySelector<HTMLElement>("#tip")!;
    window.addEventListener("pointermove", e => {
        mouse = [e.clientX, e.clientY];
        name();
    });
    document.addEventListener("pointerleave", () => {
        mouse = undefined;
        name();
    });
    return document.querySelector<HTMLElement>("#items")!;
}
