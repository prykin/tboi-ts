// The health of Isaac with the setting `qualityOfLife`: a red heart may be empty as long as he has others, he pays with the red ones first, and the
// number beside the hearts says how often he comes back to life.
import {_root, scripts} from "./flash/display";
import type {Room} from "./game/types";
import {Item} from "./game/values";
import {settings} from "./settings";

/** What he pays each time, and who takes it: the blood donation machine, the devil beggar, the IV Bag and Blood Rights, then the Razor Blade. */
const PAYMENT = 0.5, TAKERS = [201, 202];
/** The first floor on which everything takes a whole heart. The Wafer makes it half of one again. */
const WOMB = 7;

/**
 * Isaac pays with his red hearts down to the last half, then with the soul hearts, and the eternal heart comes last. In the original the last half
 * of a red heart stays and the soul hearts are taken instead, the eternal one is even taken first.
 *
 * Nothing else has to change: the game shows an empty heart and lets it blink like the last half, and its hits have always killed only whoever has no
 * heart of any kind left. So Isaac dies with the last half of a heart, whatever kind it is.
 */
function redHeartsFirst(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {hurtPlayer, payHalfHeart} = $;
            /**
             * The hit of the game. The first release takes whoever has no red heart for dead and does not hurt him at all. ??? has half of one there
             * and no room for any, then the soul hearts decide. The later ones, which pay with a script of their own, ask for the others themselves.
             */
            const hit: Room["hurtPlayer"] = (...of) => {
                const {player} = $, {hp, maxHp} = player;
                if (payHalfHeart !== undefined || hp > 0 || player.isEnding) return hurtPlayer.call($, ...of);
                Object.assign(player, {hp: PAYMENT, maxHp: 0});
                const isHurt = hurtPlayer.call($, ...of);
                Object.assign(player, {hp, maxHp});
                return isHurt;
            };
            /** What he had before the script moved something from one kind to the other, and what is left. */
            let had: {red: number; soul: number} | undefined;
            $.hurtPlayer = function (damage: number, killer: number, ...rest: [isNotDeadly: boolean]) {
                if (!settings.qualityOfLife) return hurtPlayer.call($, damage, killer, ...rest);
                if (damage !== PAYMENT || !TAKERS.includes(killer)) return hit(damage, killer, ...rest);
                const {player} = $, isAside = !(_root.soulHearts > 0), eternal = _root.hasEternalHeart;
                // the scripts put the soul hearts aside for this call if the red ones shall be taken, and then back again
                const before = had ?? {red: player.hp, soul: isAside ? $.tmp11 || 0 : _root.soulHearts}, red = Math.min(before.red, player.maxHp);
                const price = _root.floorNumber >= WOMB && !$.itemCounts[Item.TheWafer] ? 1 : PAYMENT;
                const ofRed = Math.min(Math.max(red, 0), price), ofSoul = Math.min(before.soul, price - ofRed);
                // the hit takes soul hearts if there are any, so it gets the price in soul hearts and finds everything else as it is afterwards
                player.hp = red - ofRed;
                _root.soulHearts = before.soul - ofSoul + price;
                if (ofRed + ofSoul < price) _root.hasEternalHeart = false;
                $.tmp11 = 0;
                // Wrath of the Lamb forgets the eternal heart when it asks whether he dies, so it has to be told
                const isHurt = hit(damage, killer, !!_root.hasEternalHeart), left = isHurt ? {red: red - ofRed, soul: _root.soulHearts} : before;
                if (!isHurt) _root.hasEternalHeart = eternal;
                // the last half is gone at once where a whole heart is taken; the game does not take that for the moment of the Whore of Babylon
                else if (!left.red && player.maxHp > 0 && !player.isEnding &&
                    _root.itemCounts[Item.WhoreOfBabylon] && !$.itemCounts[Item.WhoreOfBabylon]) {
                    $.itemCounts[Item.WhoreOfBabylon] = 1.2;
                    $.becomeBabylon();
                }
                player.hp = left.red;
                if (had) had = left;
                if (isAside) {
                    $.tmp11 = left.soul;
                    _root.soulHearts = 0;
                } else _root.soulHearts = left.soul;
                return isHurt;
            };
            // the first release pays without a script of its own
            if (payHalfHeart) $.payHalfHeart = function (isSilent: boolean) {
                if (!settings.qualityOfLife) return payHalfHeart.call($, isSilent);
                had = {red: $.player.hp, soul: _root.soulHearts};
                try {
                    payHalfHeart.call($, isSilent);
                    $.player.hp = had.red;
                    _root.soulHearts = had.soul;
                } finally {
                    had = undefined;
                }
            };
        },
    });
}

/** What Dead Cat gives. */
const NINE = 9;

/**
 * Dead Cat brings Isaac back nine times, as in Repentance, in the original eight times. The number beside the hearts is how often he comes back: x9
 * with the cat, x1 with 1up!. The original adds the life that he has now, and it forgets the Ankh.
 */
function ninthLife(): void {
    const room = scripts.clips.get(6765)!;
    scripts.clips.set(6765, {
        ...room,
        1($: Room) {
            room[1].call($, $);
            const {collectItem, onEnterFrame} = $;
            $.collectItem = function () {
                const before = _root.passiveItems.length;
                collectItem.call($);
                if (settings.qualityOfLife && _root.passiveItems.length > before && _root.passiveItems.at(-1) === Item.DeadCat)
                    $.itemCounts[Item.DeadCat] = _root.itemCounts[Item.DeadCat] = NINE;
            };
            $.onEnterFrame = function () {
                onEnterFrame!.call($);
                if (!settings.qualityOfLife || !_root.hud || !$.itemCounts) return;
                const {itemCounts: has} = $, lives = (has[Item.OneUp] ? 1 : 0) + Math.max(0, has[Item.DeadCat] || 0) + (has[Item.Ankh] ? 1 : 0);
                _root.hud.livesText = lives ? `x${lives}` : "";
            };
        },
    });
}

export function addHealth(): void {
    redHeartsFirst();
    ninthLife();
}
