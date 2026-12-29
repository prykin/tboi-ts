// What a deal with the devil costs, with the setting `qualityOfLife`. The original asks for one or two red hearts whatever Isaac has: whoever has less
// loses all his soul hearts and dies. Here the price goes by the places for red hearts: with one of them two red hearts become one and two soul
// hearts, without any it is three soul hearts. A deal that takes the last heart of any kind kills him, in the Eternal Edition too.
import {drawing} from "./drawings";
import {_root, scripts} from "./flash/display";
import type {ShapeNode} from "./flash/display";
import type {Room, Thing} from "./game/types";
import {Kind} from "./game/values";
import {settings} from "./settings";

/** The frame of a thing that lies there for a price, and those of its picture with one red heart, with two and with three soul hearts. */
const FOR_SALE = 15, ONE = 9, TWO = 10, SOULS = 11;
/** The drawings with the hearts in these frames, and the depth where they are. */
const HEARTS: Record<number, number> = {[ONE]: 3363, [TWO]: 3364, [SOULS]: 3365}, DEPTH = -16383;
/** The soul hearts of the two new prices. */
const BESIDE_RED = 2, WITHOUT_RED = 3;
/** The devil as the one who hits, and a hit that nobody survives. */
const DEVIL = 200, DEADLY = 100;

type Price = "red" | "mixed" | "souls";

/** The game keeps its own price in the frame of the picture, also while Isaac is in another room, so that one stays as it is. */
function priceOf($: Room, thing: Thing | undefined): Price | undefined {
    if (!settings.qualityOfLife || !$.isDevilRoom || !$.player) return undefined;
    if (thing?.kind !== Kind.Pickup || thing.sprite?._currentframe !== FOR_SALE) return undefined;
    const own = thing.sprite.sprite?._currentframe, places = $.player.maxHp;
    // what costs three soul hearts already, as everything does for ???, stays like that
    if (own !== ONE && own !== TWO) return undefined;
    return !(places > 0) ? "souls" : places < 2 && own === TWO ? "mixed" : "red";
}

function showPrices($: Room): void {
    if (!$.isDevilRoom || !$.things) return;
    for (const thing of Object.values($.things)) {
        const price = priceOf($, thing);
        if (!price) continue;
        const {sprite} = thing.sprite, hearts = sprite.__.children.find((n: {depth: number}) => n.depth === DEPTH) as ShapeNode | undefined;
        const id = price === "red" ? HEARTS[sprite._currentframe] : price === "souls" ? HEARTS[SOULS] : drawing("price");
        if (hearts && hearts.charId !== id) hearts.charId = id;
    }
}

/** He can not live without any heart, and nothing protects him from that. */
function die($: Room): void {
    _root.soulHearts = 0;
    Object.assign($, {invulnerableUntil: -100, shieldTimer: -1, unicornTimer: -1, ponyChargeTimer: 0, decoyTimer: 0});
    $.hurtPlayer(DEADLY, DEVIL, false);
}

export function pricesByHearts(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {handleContact, onEnterFrame} = $;
            /** A deal was made: whether he had less than it costs. What he has got may bring hearts, that is known with the next frame. */
            let deal: {isShort: boolean; frame: number} | undefined;
            $.handleContact = function () {
                const thing = $.higherThing, price = priceOf($, thing), deals = _root.devilDealCount;
                if (price !== "mixed" && price !== "souls") {
                    handleContact.call($);
                    if (settings.qualityOfLife && $.isDevilRoom && _root.devilDealCount > deals) deal = {isShort: false, frame: $.roomFrame};
                    return;
                }
                const {sprite} = thing.sprite, own = sprite._currentframe, had = _root.soulHearts, {hurtPlayer} = $;
                // the game takes the price of the frame: one red heart, the rest comes afterwards, or the three soul hearts
                sprite.gotoAndStop(price === "mixed" ? ONE : SOULS);
                // The Wafer makes less of a hit and a shield nothing at all, but a price is a price
                if (price === "souls") $.hurtPlayer = (damage, killer, isNotDeadly) => {
                    const before = _root.soulHearts, isHurt = hurtPlayer.call($, damage, killer, isNotDeadly);
                    if (killer === DEVIL) _root.soulHearts = Math.max(0, before - WITHOUT_RED);
                    return isHurt;
                };
                try {
                    handleContact.call($);
                } finally {
                    $.hurtPlayer = hurtPlayer;
                }
                if (!(_root.devilDealCount > deals)) {
                    sprite.gotoAndStop?.(own);
                    return;
                }
                deal = {isShort: price === "mixed" && had < BESIDE_RED, frame: $.roomFrame};
                if (price === "mixed") _root.soulHearts = Math.max(0, _root.soulHearts - BESIDE_RED);
            };
            $.onEnterFrame = function () {
                onEnterFrame!.call($);
                showPrices($);
                if (!deal || !$.player || $.roomFrame === deal.frame) return;
                const {isShort} = deal, hasNone = !($.player.maxHp > 0 || _root.soulHearts > 0 || _root.hasEternalHeart);
                deal = undefined;
                if ((isShort || hasNone) && !$.player.isEnding) die($);
            };
        },
    });
}
