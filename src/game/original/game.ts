// Sprite 6765: one room of the game, all gameplay logic.
// Converted from ActionScript 2 bytecode by tools/convert.ts.
import type {FrameScripts} from "../../flash/scripts";
import {Key, Mouse, _root, either, eq, flash, getTimer, gone, int, keys, random, removeMovieClip, safe} from "../../flash";
import {ActiveItem, Boss, Card, Character, Item, Kind, RoomCell, Unlock} from "../values";
import type {MovieClip} from "../../flash/movieclip";
import type {Index, Page, Picture, Room, Root, Scratch, Thing} from "../types";
import {settings} from "../../settings";

export const game: FrameScripts = {
    1($: Room) {
        /**
         * Step of the floor generator: makes the cell a room if it is empty, has less than two neighbours and the floor is not full yet.
         * The start cell 35 is always accepted.
         */
        $.tryAddRoom = function tryAddRoom(cell: Index): void {
            $.tmp2 = _root.roomLayouts?.[cell + 1] + _root.roomLayouts?.[cell - 1] + _root.roomLayouts?.[cell + 10] + _root.roomLayouts?.[cell - 10];
            if (_root.roomLayouts?.[cell] == 0 && $.tmp2 < 2 && $.tmp5 < $.tmp6 || cell == 35) {
                safe(_root.roomLayouts)[cell] = 1;
                $.nextFrontier?.push?.(cell);
                $.tmp8++;
                if (cell != 35) {
                    $.tmp5++;
                }
            }
        };
        /**
         * Remembers a costume as owned and puts it into its slot of the head (0 to 5), over the costume that was there. Costumes 42 and
         * 58 are listed twice, the first case wins.
         */
        $.wearCostume = function wearCostume(costume: number): void {
            let slot = 0;
            safe(_root.ownedCostumes)[costume] = true;
            switch (costume) {
                case 10:
                case 11:
                case 12:
                case 31:
                case 37:
                    slot = 2;
                    break;
                case 4:
                case 6:
                case 7:
                case 9:
                case 16:
                case 19:
                case 21:
                case 23:
                case 28:
                case 29:
                case 32:
                    slot = 5;
                    break;
                case 2:
                case 5:
                case 20:
                case 30:
                case 34:
                    slot = 3;
                    break;
                case 3:
                case 8:
                case 22:
                case 36:
                    slot = 4;
                    break;
                case 26:
                case 24:
                case 27:
                case 33:
                case 35:
                    slot = 1;
                    break;
                case 13:
                case 14:
                case 15:
                case 17:
                case 18:
                case 25:
                case 39:
                    slot = 0;
            }
            safe(_root.costumeSlots)[slot] = costume;
        };
        /**
         * Called by pictures of bosses to show the look of the alternate boss. Without mode: frame 1, 2 or 3 for bossVariant false, 1 or
         * 2. With a mode only bossVariant 2 changes the frame, and mode 2 inside of the player always gives frame 1.
         */
        $.showAltBossPicture = function showAltBossPicture(clip: MovieClip): void {
            if ($.bossVariant) {
                clip?.gotoAndStop?.(2);
            } else {
                clip?.gotoAndStop?.(1);
            }
        };
        /**
         * Computes the damage of a tear from items, trinkets, character and effects. Stores the value for the pause screen in
         * _root.tearDamage before the trinkets are added. In hard mode high values are reduced.
         */
        $.getTearDamage = function getTearDamage(): number {
            let damage = 0;
            if ($.hasDevilPower) {
                damage += 2;
            }
            damage += $.razorBonus;
            if ($.itemCounts?.[Item.BloodOfTheMartyr]) {
                damage++;
            }
            if ($.itemCounts?.[Item.TheSmallRock]) {
                damage++;
            }
            if ($.itemCounts?.[Item.MoneyEqualsPower]) {
                damage += _root.coins * 0.04;
            }
            if ($.itemCounts?.[Item.WhoreOfBabylon] > 0) {
                damage += $.itemCounts?.[Item.WhoreOfBabylon] * $.itemCounts?.[Item.WhoreOfBabylon] * 1.5;
            }
            damage += $.itemCounts?.[Item.Steven] + $.itemCounts?.[Item.Pentagram] + $.itemCounts?.[Item.GrowthHormones] + $.itemCounts?.[Item.TheMark] + ($.itemCounts?.[Item.ThePact] + $.itemCounts?.[Item.MaxsHead]) * 0.5 + ($.itemCounts?.[Item.MagicMushroom] + $.itemCounts?.[Item.TheHalo] + $.itemCounts?.[Item.OddMushroomLarge]) * 0.3;
            if ($.itemCounts?.[Item.OddMushroomSmall]) {
                damage *= 0.9;
                damage -= 0.4;
            }
            if ($.demonForm > 0) {
                damage += 0.7;
            }
            damage = 3.5 * Math.sqrt(1 + damage * 1.2);
            let characterBonus: any = [0, 0, 0.2, 0.35, 0.05, -0.25];
            damage *= 1 + characterBonus?.[_root.character];
            _root.tearDamage = damage;
            // BUG OF THE ORIGINAL: While Isaac does not charge a tear, `chargeStartFrame` is undefined, and the damage becomes "not a
            // number". Effect: With Chocolate Milk Mom's Knife, in Wrath of the Lamb the blue flies too, hurt nobody unless Isaac is
            // charging.
            if ($.itemCounts?.[Item.ChocolateMilk] && (settings.questionableFixes ? !$.itemCounts?.[Item.Brimstone] && $.chargeStartFrame != undefined : !$.itemCounts?.[Item.Brimstone])) {
                $.tearCharge = Math.max(1, Math.min(5, 1 + ($.roomFrame - $.chargeStartFrame) / 10) * 1.8 - 2);
                damage *= $.tearCharge;
            }
            return damage;
        };
        /** Adds an item to the treasure pool, or with a chance of one in three to the devil pool. */
        $.addToTreasureOrDevilPool = function addToTreasureOrDevilPool(item: Item): void {
            if (random(3) != 0) {
                _root.treasurePool?.push?.(item);
            } else {
                _root.devilPool?.push?.(item);
            }
        };
        /**
         * Fills the item pools of all kinds of rooms and the trinket pool, with the unlocked items and some chance. Items of the boss,
         * shop and chest pools are then taken out of the treasure pool, one copy each.
         */
        $.fillItemPools = function fillItemPools(): void {
            _root.treasurePool = [Item.TheSadOnion, Item.TheSadOnion, Item.TheInnerEye, Item.SpoonBender, Item.MaxsHead, Item.MyReflection, Item.NumberOne, Item.BloodOfTheMartyr, Item.BrotherBobby, Item.BrotherBobby, Item.HaloOfFlies, Item.MagicMushroom, Item.TheVirus, Item.RoidRage, Item.LessThanThree, Item.Boom, Item.Boom, Item.TheCompass, Item.Lunch, Item.Dinner, Item.Dessert, Item.Breakfast, Item.RottenMeat, Item.WoodenSpoon, Item.TheBelt, Item.MomsUnderwear, Item.MomsHeels, Item.MomsLipstick, Item.WireCoatHanger, Item.MrBoom, Item.TammysHead, Item.MomsBra, Item.Kamikaze, Item.MomsPad, Item.Teleport, Item.DoctorsRemote, Item.CupidsArrow, Item.ShoopDaWhoop, Item.Steven, Item.Pentagram, Item.Magneto, Item.TreasureMap, Item.MomsEye, Item.LemonMishap, Item.DistantAdmiration, Item.BookOfShadows, Item.WiggleWorm, Item.TheLadder, Item.CharmOfTheVampire, Item.AnarchistCookbook, Item.TheHourglass, Item.SisterMaggy, Item.ChocolateMilk, Item.GrowthHormones, Item.MiniMush, Item.Rosary, Item.PHD, Item.XrayVision, Item.MyLittleUnicorn, Item.DeckOfCards, Item.OuijaBoard, Item.OddMushroomSmall, Item.OddMushroomLarge, Item.DeadSeaScrolls, Item.BobbyBomb, Item.ForeverAlone, Item.BucketOfLard];
            _root.bossPool = [Item.Lunch, Item.Dinner, Item.Dessert, Item.Breakfast, Item.RottenMeat, 27 + random(2), 29 + random(3), 29 + random(3), Item.WireCoatHanger, Item.Pentagram];
            _root.secretRoomPool = [Item.OneUp, Item.OneUp, Item.RawLiver, Item.BobsRottenHead, Item.MyLittleUnicorn, Item.MyLittleUnicorn];
            _root.shopPool = [Item.TreasureMap, Item.SteamSale, Item.TheCompass, Item.TheLadder];
            _root.chestPool = [Item.TammysHead, 27 + random(2), 29 + random(3), Item.RottenMeat, Item.TheSadOnion, Item.Steven];
            _root.devilPool = [Item.BrotherBobby, Item.SisterMaggy, Item.TheMark, Item.ThePact, Item.DeadCat, Item.Brimstone, Item.OuijaBoard];
            _root.challengePool = [Item.RottenMeat, Item.SkeletonKey, Item.Boom, Item.TheCompass, Item.Teleport, Item.GrowthHormones, Item.RoidRage, Item.TheVirus];
            if (random(2) == 0) {
                _root.treasurePool?.push?.(Item.SkeletonKey);
            }
            if (random(3) != 0 && _root.unlocks?.[Unlock.Necronomicon]) {
                if (random(3) == 0) {
                    _root.devilPool?.push?.(Item.TheNecronomicon);
                } else {
                    _root.treasurePool?.push?.(Item.TheNecronomicon);
                }
            }
            if (random(2) == 0) {
                _root.shopPool?.push?.(Item.NineVolt);
            }
            if (random(2) == 0) {
                _root.shopPool?.push?.(Item.TheBattery);
            }
            if (random(5) == 0) {
                _root.devilPool?.push?.(Item.Technology);
            } else {
                _root.treasurePool?.push?.(Item.Technology);
            }
            if (random(3) == 0) {
                _root.devilPool?.push?.(Item.LordOfThePit);
            }
            if (random(3) == 0) {
                _root.devilPool?.push?.(Item.WeNeedToGoDeeper);
            } else if (random(2) == 0) {
                _root.secretRoomPool?.push?.(Item.WeNeedToGoDeeper);
            }
            if (_root.unlocks?.[Unlock.Judas] && _root.character != Character.Judas) {
                if (random(3) == 0) {
                    _root.treasurePool?.push?.(Item.TheBookOfBelial);
                } else if (random(2) == 0) {
                    _root.secretRoomPool?.push?.(Item.TheBookOfBelial);
                } else {
                    _root.devilPool?.push?.(Item.TheBookOfBelial);
                }
            }
            if (_root.unlocks?.[Unlock.Magdalene]) {
                _root.treasurePool?.push?.(Item.YumHeart);
            }
            if (_root.unlocks?.[Unlock.Cain]) {
                if (random(3) != 0) {
                    _root.treasurePool?.push?.(Item.LuckyFoot);
                } else {
                    _root.devilPool?.push?.(Item.LuckyFoot);
                }
            }
            if (_root.unlocks?.[Unlock.BookOfRevelations]) {
                _root.shopPool?.push?.(Item.BookOfRevelations);
            }
            if (_root.unlocks?.[Unlock.Noose] && random(3) != 0) {
                _root.secretRoomPool?.push?.(Item.Transcendence);
            }
            if (_root.unlocks?.[Unlock.Nail] && random(3) != 0) {
                _root.devilPool?.push?.(Item.TheNail);
            }
            if (_root.unlocks?.[Unlock.Quarter]) {
                if (random(3) != 0) {
                    _root.treasurePool?.push?.(Item.AQuarter);
                } else {
                    _root.devilPool?.push?.(Item.AQuarter);
                }
            }
            if (_root.unlocks?.[Unlock.FetusInAJar]) {
                _root.treasurePool?.push?.(Item.DrFetus);
            }
            if (_root.unlocks?.[Unlock.Poop]) {
                _root.treasurePool?.push?.(Item.ThePoop);
            }
            if (_root.unlocks?.[Unlock.RadioactiveSpider]) {
                _root.secretRoomPool?.push?.(Item.SpiderBite);
            }
            if (_root.unlocks?.[Unlock.Spelunker]) {
                _root.treasurePool?.push?.(Item.SpelunkerHat);
            }
            if (_root.unlocks?.[Unlock.MonstrosTooth]) {
                _root.treasurePool?.push?.(Item.MonstrosTooth);
            }
            // BUG OF THE ORIGINAL: Two items are mixed up in this condition and the next one. Effect: Lil Chubby unlocked brings Loki's
            // Horns into the pool of the treasure rooms, and Loki's Horns unlocked bring Lil Chubby.
            if (_root.unlocks?.[Unlock.LilChubby]) {
                // Repair of mistake 21 in ORIGINAL-BUGS.md.
                _root.treasurePool?.push?.(settings.questionableFixes ? Item.LilChubby : Item.LokisHorns);
            }
            if (_root.unlocks?.[Unlock.LokisHorns]) {
                // Repair of mistake 21 in ORIGINAL-BUGS.md.
                _root.treasurePool?.push?.(settings.questionableFixes ? Item.LokisHorns : Item.LilChubby);
            }
            if (_root.unlocks?.[Unlock.Bandage] && random(3) != 0) {
                _root.bossPool?.push?.(Item.SuperBandage);
            }
            if (_root.unlocks?.[Unlock.Cross]) {
                _root.treasurePool?.push?.(Item.TheRelic);
            }
            if (_root.unlocks?.[Unlock.BagOfPennies]) {
                _root.treasurePool?.push?.(Item.SackOfPennies);
            }
            if (_root.unlocks?.[Unlock.RoboBaby]) {
                _root.treasurePool?.push?.(Item.RoboBaby);
            }
            if (_root.unlocks?.[Unlock.Gamekid]) {
                _root.treasurePool?.push?.(Item.TheGamekid);
            }
            if (_root.unlocks?.[Unlock.BookOfSins]) {
                if (random(3) != 0) {
                    _root.treasurePool?.push?.(Item.TheBookOfSin);
                } else {
                    _root.devilPool?.push?.(Item.TheBookOfSin);
                }
            }
            if (_root.unlocks?.[Unlock.LittleGish]) {
                _root.treasurePool?.push?.(Item.LittleGish);
            }
            if (_root.unlocks?.[Unlock.LittleSteven]) {
                _root.treasurePool?.push?.(Item.LittleSteve);
            }
            if (_root.unlocks?.[Unlock.LittleChad]) {
                _root.treasurePool?.push?.(Item.LittleChad);
            }
            if (_root.unlocks?.[Unlock.Halo]) {
                _root.treasurePool?.push?.(Item.TheHalo);
            }
            if (_root.unlocks?.[Unlock.MomsPillBottle]) {
                _root.treasurePool?.push?.(Item.MomsBottleOfPills);
            }
            if (_root.unlocks?.[Unlock.CommonCold]) {
                if (random(3) != 0) {
                    _root.treasurePool?.push?.(Item.TheCommonCold);
                } else {
                    _root.devilPool?.push?.(Item.TheCommonCold);
                }
            }
            if (_root.unlocks?.[Unlock.Parasite]) {
                if (random(3) != 0) {
                    _root.treasurePool?.push?.(Item.TheParasite);
                } else {
                    _root.devilPool?.push?.(Item.TheParasite);
                }
            }
            if (_root.unlocks?.[Unlock.TheD6]) {
                _root.treasurePool?.push?.(Item.TheDice);
            }
            if (_root.unlocks?.[Unlock.MrMega]) {
                _root.treasurePool?.push?.(Item.MrMega);
            }
            if (_root.unlocks?.[Unlock.PinkingShears]) {
                _root.treasurePool?.push?.(Item.ThePinkingShears);
            }
            if (_root.unlocks?.[Unlock.Wafer]) {
                _root.treasurePool?.push?.(Item.TheWafer);
            }
            if (_root.unlocks?.[Unlock.MoneyIsPower]) {
                if (random(3) != 0) {
                    _root.treasurePool?.push?.(Item.MoneyEqualsPower);
                } else {
                    _root.devilPool?.push?.(Item.MoneyEqualsPower);
                }
            }
            if (_root.unlocks?.[Unlock.MomsContact]) {
                _root.treasurePool?.push?.(Item.MomsContacts);
            }
            if (_root.unlocks?.[Unlock.Bean]) {
                _root.treasurePool?.push?.(Item.TheBean);
            }
            if (_root.unlocks?.[Unlock.MomsKnife]) {
                $.addToTreasureOrDevilPool(Item.MomsKnife);
            }
            if (_root.unlocks?.[Unlock.DeadBird]) {
                _root.treasurePool?.push?.(Item.DeadBird);
            }
            if (_root.unlocks?.[Unlock.Curse]) {
                $.addToTreasureOrDevilPool(Item.WhoreOfBabylon);
            }
            if (_root.unlocks?.[Unlock.Razor]) {
                $.addToTreasureOrDevilPool(Item.RazorBlade);
            }
            if (_root.unlocks?.[Unlock.GuardianAngel]) {
                _root.treasurePool?.push?.(Item.GuardianAngel);
            }
            if (_root.unlocks?.[Unlock.BagOfBombs]) {
                _root.treasurePool?.push?.(Item.BombBag);
            }
            if (_root.unlocks?.[Unlock.DemonBaby]) {
                $.addToTreasureOrDevilPool(Item.DemonBaby);
            }
            if (_root.unlocks?.[Unlock.ForgetMeNow]) {
                $.addToTreasureOrDevilPool(Item.ForgetMeNow);
            }
            if (_root.unlocks?.[Unlock.MonsterManuel]) {
                $.addToTreasureOrDevilPool(Item.MonsterManuel);
            }
            for ($.j of keys(_root.bossPool)) {
                for ($.i = 0; $.i < _root.treasurePool?.length; $.i++) {
                    if (eq(_root.bossPool?.[$.j], _root.treasurePool?.[$.i])) {
                        _root.treasurePool?.splice?.($.i, 1);
                        break;
                    }
                }
            }
            for ($.j of keys(_root.shopPool)) {
                for ($.i = 0; $.i < _root.treasurePool?.length; $.i++) {
                    if (eq(_root.shopPool?.[$.j], _root.treasurePool?.[$.i])) {
                        _root.treasurePool?.splice?.($.i, 1);
                        break;
                    }
                }
            }
            for ($.j of keys(_root.chestPool)) {
                for ($.i = 0; $.i < _root.treasurePool?.length; $.i++) {
                    if (eq(_root.chestPool?.[$.j], _root.treasurePool?.[$.i])) {
                        _root.treasurePool?.splice?.($.i, 1);
                        break;
                    }
                }
            }
        };
        /** Sets all values of a new run: items, money, starting costume and the values of the character, item pools and pill effects. */
        $.resetRun = function resetRun(): void {
            _root.fadeScreen(120);
            if (gone($)) return;
            _root.exitDoor = undefined;
            _root.playerTint = [1, 1, 1];
            _root.pillfirst = true;
            _root.heldThrowable = false;
            // BUG OF THE ORIGINAL: A new run sets back the floor of the last Greed, `lastkeeps`, but not the one of the last door to the
            // devil room, `lastdev`. The Eternal Edition does. Effect: Until the game is started again a door of the run before still
            // counts: a door on the sixth floor leaves a quarter of the chance on the floors 2 to 7 of the next run, until a new one opens.
            // In Wrath of the Lamb the first door of a run can be that of an angel then. Not repaired: it is a matter of taste, so the
            // setting `qualityOfLife` of the port does it, outside of the generated code.
            _root.lastGreedFloor = 0;
            _root.soulHearts = 0;
            _root.heldPillOrCard = undefined;
            _root.killsSinceVampHeal = 0;
            _root.pickupGiverCharge = 0;
            if (_root.floorNumber > 2) {
                _root.musicFadesOut = true;
            }
            _root.floorNumber = 1;
            _root.horsemenKilled = 0;
            _root.activeItem = 0;
            _root.weaponLook = 1;
            _root.headLook = 1;
            _root.bodyLook = 1;
            _root.fallenState = 0;
            _root.costumeSlots = [1, 1, 1, 1, 1];
            _root.gotChallengeItems = false;
            _root.ownedCostumes = [];
            if (_root.character > 0 && _root.character < 4) {
                $.wearCostume?.(_root.character + 9);
                _root.isStartItemPending = true;
            }
            _root.coins = _root.bombs = _root.keys = 0;
            _root.miniBossesLeft = [0, 1, 2, 3, 5, 6];
            _root.playerSkin = _root.character + 1;
            switch (_root.character) {
                case Character.Isaac:
                    _root.bombs++;
                    break;
                case Character.Magdalene:
                    _root.playerSkin = 3;
                    break;
                case Character.Cain:
                    _root.playerSkin = 2;
                    _root.keys++;
                    break;
                case Character.Judas:
                    _root.playerSkin = 4;
                    _root.coins += 3;
                    break;
                case Character.BlueBaby:
                    _root.playerSkin = 5;
                    $.wearCostume?.(31);
                    _root.isStartItemPending = true;
                    break;
                case Character.Eve:
                    _root.playerSkin = 6;
                    $.wearCostume?.(37);
                    _root.isStartItemPending = true;
            }
            _root.playerHp = 1000;
            _root.powerItemScore = 0;
            _root.passiveItems = [];
            _root.activeItemId = 0;
            _root.pillEffects = [];
            _root.krampusFloor = false;
            _root.hadHeadlessHorseman = false;
            _root.isUnhurt = true;
            _root.devilDealCount = 0;
            _root.tearDelay = 10;
            _root.tearRange = 23;
            if (_root.character == Character.Cain) {
                _root.tearRange -= 5;
            }
            let characterBonus: any = [0, 0, 0.2, 0.35, 0.05, -0.25];
            $.aux1 = 1 + characterBonus?.[_root.character];
            _root.tearDamage = 3.5 * $.aux1;
            _root.itemCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            $.fillItemPools();
        };
        /** Marks the secret room as found and plays the music for it, once for each floor. */
        $.revealSecretRoom = function revealSecretRoom(): void {
            if (!_root.isSecretRoomFound) {
                _root.jingle = _root.playSound("secret room find.mp", 100);
                _root.isSecretRoomFound = true;
            }
        };
        /** Shows on the current map tile which pickup was left behind in the room $.index. */
        $.showPickupIcon = function showPickupIcon(): void {
            if (_root.mapPickupIcons?.[$.index] > 0) {
                $.minimapTile?.pickupIcon?.gotoAndStop?.(_root.mapPickupIcons?.[$.index]);
            } else {
                $.minimapTile?.pickupIcon?.gotoAndStop?.("empty");
            }
        };
        /**
         * Draws the map of the floor into the bitmap of the small map: first the known rooms, then the pictures of the special rooms
         * that were found. In the devil room, the error room and on dark floors only one tile is drawn.
         */
        $.drawMinimap = function drawMinimap(): void {
            $.savedQuality = _root._quality;
            if ($.savedQuality != "high") {
                _root._quality = "high";
            }
            _root.minimapBitmap?.fillRect?.(_root.minimapBitmap?.rectangle, 0);
            $.mapMaxX = undefined;
            if ($.isDevilRoom || $.isErrorRoom) {
                $.index = 35;
                $.tmp1 = $.index % 10 * 25 + 15;
                $.tmp2 = Math.round($.index / 10 - 0.5) * 10 + 7;
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.translate?.($.tmp1, $.tmp2);
                $.drawMatrix?.scale?.(_root._xscale / 100, _root._yscale / 100);
                $.minimapTile?.gotoAndStop?.(7);
                _root.minimapBitmap?.draw?.($.minimapTile, $.drawMatrix);
                $.mapMinX = $.tmp1;
                $.mapMaxX = $.tmp1;
                $.mapMinY = $.tmp2;
                $.mapMaxY = $.tmp2;
            } else {
                for ($.index of keys(_root.roomLayouts)) {
                    if ($.index < 110) {
                        if (_root.roomLayouts?.[$.index] != 0 && (_root.seenRooms?.[$.index] || $.itemCounts?.[Item.TreasureMap]) && (!eq(_root.secretRoom, $.index) || _root.visitedRooms?.[$.index] && (!eq($.index, _root.challengeRoom) || _root.challengeDone))) {
                            $.drawMatrix = new flash.geom.Matrix();
                            $.tmp1 = $.index % 10 * 25 + 15;
                            $.tmp2 = Math.round($.index / 10 - 0.5) * 10 + 7;
                            if ($.tmp1 > 0) {
                                if ($.mapMaxX == undefined) {
                                    $.mapMinX = $.mapMaxX = $.tmp1;
                                    $.mapMinY = $.mapMaxY = $.tmp2;
                                } else {
                                    $.mapMinX = Math.min($.tmp1, $.mapMinX);
                                    $.mapMaxX = Math.max($.tmp1, $.mapMaxX);
                                    $.mapMinY = Math.min($.tmp2, $.mapMinY);
                                    $.mapMaxY = Math.max($.tmp2, $.mapMaxY);
                                }
                                $.drawMatrix?.translate?.($.tmp1, $.tmp2);
                                if (eq(_root.currentRoom, $.index)) {
                                    $.minimapTile?.gotoAndStop?.(3);
                                } else if (_root.visitedRooms?.[$.index]) {
                                    $.minimapTile?.gotoAndStop?.(2);
                                } else {
                                    $.minimapTile?.gotoAndStop?.(1);
                                }
                                $.showPickupIcon();
                                $.drawMatrix?.scale?.(_root._xscale / 100, _root._yscale / 100);
                                _root.minimapBitmap?.draw?.($.minimapTile, $.drawMatrix);
                            }
                        }
                    }
                }
                for ($.index = 0; $.index < _root.roomLayouts?.length; $.index++) {
                    if (_root.roomLayouts?.[$.index] != 0 && $.index < 110) {
                        $.drawMatrix = new flash.geom.Matrix();
                        $.tmp1 = $.index % 10 * 25 + 15;
                        $.tmp2 = Math.round($.index / 10 - 0.5) * 10 + 7;
                        $.drawMatrix?.translate?.($.tmp1, $.tmp2);
                        $.drawMatrix?.scale?.(_root._xscale / 100, _root._yscale / 100);
                        $.minimapTile?.gotoAndStop?.(1);
                        if (eq(_root.shopRoom, $.index) && (_root.isShopDiscovered || $.itemCounts?.[Item.TheCompass])) {
                            $.minimapTile?.gotoAndStop?.(4);
                        } else if (eq(_root.treasureRoom, $.index) && ($.itemCounts?.[Item.TheCompass] || _root.isTreasureKnown)) {
                            $.minimapTile?.gotoAndStop?.(5);
                        } else if (eq(_root.bossRoom, $.index) && ($.itemCounts?.[Item.TheCompass] || _root.isBossRoomDiscovered)) {
                            $.minimapTile?.gotoAndStop?.(6);
                        } else if (eq(_root.secretRoom, $.index) && ($.itemCounts?.[Item.TreasureMap] || _root.isSecretRoomFound)) {
                            $.minimapTile?.gotoAndStop?.(7);
                        } else if (eq(_root.miniBossRoom, $.index) && ($.itemCounts?.[Item.TheCompass] || _root.miniBossRoomSeen)) {
                            $.minimapTile?.gotoAndStop?.(8);
                        } else if (eq(_root.arcadeRoom, $.index) && ($.itemCounts?.[Item.TheCompass] || _root.arcadeRoomSeen)) {
                            $.minimapTile?.gotoAndStop?.(9);
                        } else if (eq(_root.challengeRoom, $.index) && ($.itemCounts?.[Item.TheCompass] || _root.isChallengeDiscovered)) {
                            $.minimapTile?.gotoAndStop?.(10);
                        }
                        if ($.minimapTile?._currentframe > 1) {
                            $.showPickupIcon();
                            _root.minimapBitmap?.draw?.($.minimapTile, $.drawMatrix);
                            $.mapMinX = Math.min($.tmp1, $.mapMinX);
                            $.mapMaxX = Math.max($.tmp1, $.mapMaxX);
                            $.mapMinY = Math.min($.tmp2, $.mapMinY);
                            $.mapMaxY = Math.max($.tmp2, $.mapMaxY);
                        }
                    }
                }
            }
            safe(_root.minimapClip)._xscale = safe(_root.minimapClip)._yscale = 10000 / _root._xscale;
            safe(_root.minimapClip)._x = 130 - ($.mapMaxX + $.mapMinX) / 2;
            safe(_root.minimapClip)._y = 40 - ($.mapMaxY + $.mapMinY) / 2;
            if ($.savedQuality != "high") {
                _root._quality = $.savedQuality;
            }
        };
        /** Turns a tile of the room into a position, returned in $.vectorX and $.vectorY. */
        $.getTilePosition = function getTilePosition(tile: number): void {
            let column = tile % $.gridColumns;
            let row = Math.round(tile / $.gridColumns - 0.5);
            $.vectorX = column * $.tileSize;
            $.vectorY = row * $.tileSize;
        };
        /**
         * Returns the tile at a position. Positions outside of the room are moved to its edge, with keepInside to the area inside of the
         * walls.
         */
        $.getTileAt = function getTileAt(posX: number, posY: number, keepInside: boolean): number {
            if (keepInside) {
                posX = Math.min(560, Math.max(80, posX));
                posY = Math.min(400, Math.max(160, posY));
            } else {
                posX = Math.min(620, Math.max(20, posX));
                posY = Math.min(447, Math.max(110, posY));
            }
            posX /= $.tileSize;
            posY /= $.tileSize;
            posX = Math.round(posX);
            posY = Math.round(posY);
            posX = Math.max(0, Math.min($.gridColumns - 1, posX));
            posY = Math.max(0, posY);
            return posX + $.gridColumns * posY;
        };
        /**
         * Returns [x, y] of the first pixel of a cell of the collision grid. The grid is a bitmap, a cell of 100x100 is a row of 10
         * pixels.
         */
        $.getGridCell = function getGridCell(posX: number, posY: number, columnOffset: number, rowOffset: number): number[] {
            posX -= $.gridLeft;
            posY -= $.gridTop;
            if (columnOffset == undefined) {
                return [int(posX / $.gridCellSize + 1) * $.gridCellCapacity + 1, int(posY / $.gridCellSize) + 1];
            } else {
                return [int(posX / $.gridCellSize + 1 + columnOffset) * $.gridCellCapacity + 1, int(posY / $.gridCellSize + rowOffset) + 1];
            }
        };
        /**
         * Writes the number of a thing (index + 1) into the next free pixel of a cell of the collision grid. Changes the array that was
         * passed.
         */
        $.addToGrid = function addToGrid(cell: number[], thingNumber: number): void {
            for ($.k = 0; $.thingGrid?.getPixel?.(cell?.[0], cell?.[1]) != 0 && $.k < $.gridCellCapacity; $.k++) {
                safe(cell)[0]++;
            }
            $.thingGrid?.setPixel?.(cell?.[0], cell?.[1], thingNumber);
        };
        /**
         * The same for the second grid. Things in it are not tested against each other, only against the player, tears, familiars, bombs
         * and the kinds 28 and 44.
         */
        $.addToPassiveGrid = function addToPassiveGrid(cell: number[], thingNumber: number): void {
            for ($.k = 0; $.playerSideGrid?.getPixel?.(cell?.[0], cell?.[1]) != 0 && $.k < $.gridCellCapacity; $.k++) {
                safe(cell)[0]++;
            }
            $.playerSideGrid?.setPixel?.(cell?.[0], cell?.[1], thingNumber);
        };
        /** Remembers the time at which a section of the code starts. */
        $.startProfiling = function startProfiling(section: number): void {
            safe($.profileStarts)[section] = getTimer();
        };
        /** Adds the time since startProfiling to the total of the section. */
        $.stopProfiling = function stopProfiling(section: number): void {
            safe($.sectionTimes)[section] += (getTimer() - $.profileStarts?.[section]) / 25;
        };
        /**
         * Returns one part of a random vector of the given length: the first call x, the next call y of the same vector. The second call
         * ignores its argument.
         */
        $.getRandomVectorPart = function getRandomVectorPart(distance: number): number {
            if ($.savedRandomAngle == undefined) {
                $.savedRandomAngle = Math.random() * 3.141592653589793 * 2;
                $.savedRandomLength = distance;
                return Math.cos($.savedRandomAngle) * distance;
            } else {
                distance = $.savedRandomAngle;
                $.savedRandomAngle = undefined;
                return Math.sin(distance) * $.savedRandomLength;
            }
        };
        /** False for the strong passive items. Those are given less often the more of them Isaac already has. */
        $.isOrdinaryItem = function isOrdinaryItem(item: Item): boolean {
            return item > 8 && item != Item.MagicMushroom && item != Item.RawLiver && item != Item.CupidsArrow && item != Item.Steven && item != Item.Pentagram && item != Item.MomsEye && item != Item.DistantAdmiration && item != Item.DrFetus && item != Item.WiggleWorm && item != Item.SisterMaggy && item != Item.Technology && item != Item.GrowthHormones && item != Item.LokisHorns && item != Item.SpiderBite && item != Item.LilChubby && item != Item.TheSmallRock && item != Item.SuperBandage && item != Item.RoboBaby && item != Item.LittleGish && item != Item.LittleSteve && item != Item.TheHalo && item != Item.TheCommonCold && item != Item.TheParasite && item != Item.TheWafer && item != Item.MoneyEqualsPower && item != Item.MomsContacts;
        };
        /**
         * Returns the item if it may be given now and 0 if another one has to be rolled: no item twice, not more than three shooting
         * familiars, strong items less often. In the devil room it also sets the frame with the price.
         */
        $.acceptItem = function acceptItem(item: Item): number {
            if ((item == Item.TheMark || item == Item.ThePact || item == Item.LordOfThePit || item == Item.TheNail || item == Item.DeadCat || item == Item.DemonBaby || item == Item.WhoreOfBabylon || item == Item.Brimstone) && $.isDevilRoom) {
                _root.current?.sprite?.sprite?.gotoAndStop?.(10);
            } else if ($.isDevilRoom && _root.current?.sprite?.sprite?._currentframe == 10) {
                _root.current?.sprite?.sprite?.gotoAndStop?.(9);
            }
            if (_root.character == Character.BlueBaby && $.isDevilRoom) {
                _root.current?.sprite?.sprite?.gotoAndStop?.(11);
            }
            if ((item == Item.BrotherBobby || item == Item.SisterMaggy || item == Item.RoboBaby || item == Item.LittleGish || item == Item.LittleSteve || item == Item.DemonBaby) && _root.itemCounts?.[Item.BrotherBobby] + _root.itemCounts?.[Item.SisterMaggy] + _root.itemCounts?.[Item.RoboBaby] + _root.itemCounts?.[Item.LittleGish] + _root.itemCounts?.[Item.LittleSteve] + _root.itemCounts?.[Item.DemonBaby] > 1) {
                return 0;
            } else if (either(_root.itemCounts?.[item], _root.collectedItems?.[item] && random(5) == 0)) {
                return 0;
            } else if ($.isOrdinaryItem(item)) {
                return item;
            } else if (1 / (1 + _root.powerItemScore * 3) > Math.random()) {
                return item;
            } else {
                return 0;
            }
        };
        /**
         * Picks an item from the pool that belongs to the current room, chest or beggar and takes it out of the pool. Some bosses have
         * items of their own. After 100 failed attempts it uses the treasure pool.
         */
        $.pickItem = function pickItem(): number {
            let index;
            let item = 0;
            let attempts = 0;
            while (item == 0) {
                attempts++;
                if (attempts > 100) {
                    index = random(_root.treasurePool?.length);
                    item = $.acceptItem(_root.treasurePool?.[index]);
                    if (item > 0) {
                        _root.treasurePool?.splice?.(index, 1);
                    }
                    if (!(_root.treasurePool?.length > 5)) {
                        $.fillItemPools();
                    }
                } else {
                    $.takesFromShopPool = !$.takesFromShopPool;
                    if (_root.challengePool?.length > 0 && eq(_root.currentRoom, _root.challengeRoom)) {
                        index = random(_root.challengePool?.length);
                        item = $.acceptItem(_root.challengePool?.[index]);
                        if (item > 0) {
                            _root.challengePool?.splice?.(index, 1);
                        }
                    } else if (_root.devilPool?.length > 0 && $.isDevilRoom) {
                        index = random(_root.devilPool?.length);
                        item = $.acceptItem(_root.devilPool?.[index]);
                        if (item > 0) {
                            _root.devilPool?.splice?.(index, 1);
                        }
                    } else if (_root.chestPool?.length > 0 && $.itemFromChest) {
                        index = random(_root.chestPool?.length);
                        item = $.acceptItem(_root.chestPool?.[index]);
                        if (item > 0) {
                            _root.chestPool?.splice?.(index, 1);
                        }
                    } else if ((eq(_root.currentRoom, _root.shopRoom) && $.takesFromShopPool || $.beggarPrizePool) && _root.shopPool?.length > 1) {
                        $.beggarPrizePool = false;
                        index = random(_root.shopPool?.length);
                        item = $.acceptItem(_root.shopPool?.[index]);
                        if (item > 0) {
                            _root.shopPool?.splice?.(index, 1);
                        }
                    } else if (eq(_root.currentRoom, _root.treasureRoom) && random(2) == 0 && _root.extraTreasurePool?.length > 1) {
                        index = random(_root.extraTreasurePool?.length);
                        item = $.acceptItem(_root.extraTreasurePool?.[index]);
                        if (item > 0) {
                            _root.extraTreasurePool?.splice?.(index, 1);
                        }
                    } else if (eq(_root.currentRoom, _root.secretRoom)) {
                        index = random(_root.secretRoomPool?.length);
                        item = $.acceptItem(_root.secretRoomPool?.[index]);
                        if (item > 0) {
                            _root.secretRoomPool?.splice?.(index, 1);
                        }
                    } else if (eq(_root.currentRoom, _root.bossRoom)) {
                        if (_root.bossNumber == Boss.TheFallen && _root.devilPool?.length > 0) {
                            for ($.index = 0; $.index < 100; $.index++) {
                                index = _root.devilPool?.[random(_root.devilPool?.length)];
                                if (!$.itemCounts?.[index]) {
                                    item = index;
                                    $.index = 1000;
                                }
                            }
                        // BUG OF THE ORIGINAL: The condition for Little C.H.A.D. is copied from the branch below, A Pony is meant. Effect:
                        // Whoever has Little C.H.A.D. never gets A Pony from the Headless Horseman, whoever has A Pony can get it again.
                        } else if (_root.bossNumber == Boss.HeadlessHorseman && !$.itemCounts?.[settings.questionableFixes ? Item.APony : Item.LittleChad]) {
                            safe(_root.unlocks)[Unlock.LittleChad] = true;
                            item = Item.APony;
                        } else if (_root.bossNumber == Boss.CHAD && !$.itemCounts?.[Item.LittleChad]) {
                            safe(_root.unlocks)[Unlock.LittleChad] = true;
                            item = Item.LittleChad;
                        } else if (_root.bossNumber == Boss.Gish && !$.itemCounts?.[Item.LittleGish]) {
                            safe(_root.unlocks)[Unlock.LittleGish] = true;
                            item = Item.LittleGish;
                        } else if (_root.bossNumber == Boss.Steven && (!$.itemCounts?.[Item.LittleSteve] || !$.itemCounts?.[Item.Steven])) {
                            safe(_root.unlocks)[Unlock.LittleSteven] = true;
                            if (either($.itemCounts?.[Item.LittleSteve], random(6) == 0)) {
                                item = Item.Steven;
                            } else {
                                item = Item.LittleSteve;
                            }
                        } else if (_root.isHorsemanFloor) {
                            safe(_root.unlocks)[Unlock.BookOfRevelations] = true;
                            item = Item.CubeOfMeat;
                        } else {
                            index = random(_root.bossPool?.length);
                            item = $.acceptItem(_root.bossPool?.[index]);
                            if (item > 0) {
                                _root.bossPool?.splice?.(index, 1);
                            }
                        }
                    } else {
                        index = random(_root.treasurePool?.length);
                        item = $.acceptItem(_root.treasurePool?.[index]);
                        if (item > 0) {
                            _root.treasurePool?.splice?.(index, 1);
                        }
                    }
                }
            }
            return item;
        };
        /**
         * Sets the tint of a thing: the one of its boss variant or champion colour, and unless baseOnly the one for frozen, poisoned,
         * slowed or scared things over it. tintEndFrame gets the frame at which this has to be done again.
         */
        $.updateTint = function updateTint(thing: Thing): void {
            let tmp1Scope: any = $;
            safe(thing).tintEndFrame = 200 + $.roomFrame;
            if ($.isGamekidActive) {
                safe(thing).tintEndFrame = $.unicornTimer + $.roomFrame + 1;
                $.setTint(thing, 0.3, 0.5, 1.2, 0, 0, 0);
            } else if (thing?.freezeTimer > 0) {
                $.setTint(thing, 0.22, 0.22, 0.22, 40, 40, 40);
                safe(thing).tintEndFrame = thing?.freezeTimer + $.roomFrame + 2;
            } else if (thing?.poisonTimer > 0 && thing?.kind != Kind.Pestilence && thing?.kind != Kind.Sloth) {
                tmp1Scope.tmp1 = Math.max(0.6, (200 - thing?.poisonTimer) / 200 - 0.1);
                $.setTint(thing, tmp1Scope.tmp1, 1, tmp1Scope.tmp1, 0, (1 - tmp1Scope.tmp1) * 90, 0);
            } else if (thing?.isChampion) {
                if (thing?.championColor == undefined) {
                    safe(thing).championColor = random($.championColors?.length);
                }
                tmp1Scope = {tmp1: thing?.championColor};
                $.setTint(thing, $.championColors?.[tmp1Scope.tmp1]?.[0], $.championColors?.[tmp1Scope.tmp1]?.[1], $.championColors?.[tmp1Scope.tmp1]?.[2], 0, 0, 0);
            } else if (thing?.slowTimer > 0) {
                if (thing?.slowKind == 2) {
                    $.setTint(thing, 0.5, 0.5, 0.5, -100, -100, -100);
                } else {
                    $.setTint(thing, 0.5, 0.5, 0.5, 150, 150, 150);
                }
                safe(thing).tintEndFrame = $.roomFrame + 10;
            } else if (thing?.championType) {
                tmp1Scope = {tmp1: thing?.championType};
                $.setTint(thing, $.bossVariantColors?.[tmp1Scope.tmp1]?.[0], $.bossVariantColors?.[tmp1Scope.tmp1]?.[1], $.bossVariantColors?.[tmp1Scope.tmp1]?.[2], 0, 0, 0);
            } else {
                $.setTint(thing, 1, 1, 1, 0, 0, 0);
            }
        };
        /** Mom calls Isaac and one of her four doors, not the part with index 2, shows its frame 2. */
        $.callIsaac = function callIsaac(): void {
            if (!($.lastMomCallFrame + 45 + random(120) > $.roomFrame)) {
                $.lastMomCallFrame = $.roomFrame;
                _root.playSound("Mom_Vox_Isaac_" + random(3) + ".mp");
            }
            $.activeMomPart = random(4);
            if (!($.activeMomPart < 2)) {
                $.activeMomPart++;
            }
            $.momNextActionFrame = $.roomFrame + 30;
            $.momParts?.[$.activeMomPart]?.sprite?.gotoAndStop?.(2);
        };
        /**
         * True if the picture of a kind is a symbol of its own (b10, b13 ...). False for 6, 33 and 37, which are frames of the common
         * clip.
         */
        $.hasOwnPicture = function hasOwnPicture(kind: Kind): boolean {
            return (!(kind < 7) || !(kind > 2) || kind == Kind.Bomb || kind == Kind.Pickup || kind == Kind.Familiar) && kind != Kind.Crosshair && kind != Kind.Puddle;
        };
        /**
         * Moves the picture of a flying thing to its height heightOffset and keeps the shadow on the ground. With curved the path bends
         * down near the ground.
         */
        $.applyHeight = function applyHeight(curved: boolean): void {
            if (curved) {
                let nearGround = Math.max(0, 8.5 + $.current?.heightOffset);
                safe($.current?.sprite)._y = $.current?.heightOffset * 0.5 - 15 + nearGround * nearGround;
                if ($.current?.babyKind) {
                    safe($.current?.sprite)._y += 5;
                }
            } else {
                safe($.current?.sprite)._y = $.current?.heightOffset;
            }
            if ($.current?.sprite?._xscale == 100) {
                safe($.current?.sprite?.shadow)._y = -$.current?.sprite?._y;
            } else {
                safe($.current?.sprite?.shadow)._y = -$.current?.sprite?._y / $.current?.sprite?._xscale * 100;
            }
        };
        /**
         * Gives a thing the picture of a kind, or a named variant like 80-. 72 and 73 share the picture of 71, 75 to 77 the one of 74,
         * gibs are red from floor 7 on.
         */
        $.attachPicture = function attachPicture(thing: Thing, picture: any): void {
            if ($.hasOwnPicture(picture)) {
                thing?.gotoAndStop?.(1);
                if (picture == 72 || picture == 73) {
                    picture = 71;
                }
                if (picture == 75 || picture == 76 || picture == 77) {
                    picture = 74;
                }
                if (picture == 7 && _root.floorNumber > 6 && _root.floorNumber != 9) {
                    picture = "gibs-red";
                } else {
                    picture = "b" + picture;
                }
                thing?.attachMovie?.(picture, "d", 30);
            } else {
                thing?.gotoAndStop?.(picture);
            }
        };
        /** Returns A or B, changing with every frame, for the names of the grunt sounds. */
        $.getGruntLetter = function getGruntLetter(): string {
            if ($.roomFrame % 2 == 0) {
                return "A";
            } else {
                return "B";
            }
        };
        /**
         * Creates a thing, adds it to $.things and returns it. The fraction of kind is the variant: 5.02 is a coin, 5.1 an item, 26.2
         * the third form of enemy 26. Decides about forms, champions, eternal enemies and boss variants. The first two parameters are
         * the position and later on scratch variables.
         */
        $.createThing = function createThing(xOrTemp: Scratch, yOrTemp: Scratch, angle: number, velocityX: any, velocityY: number, unused: number, kind: number, shooterKind: number): Thing {
            let loc6 = kind;
            kind = Math.round(kind);
            loc6 -= kind;
            let depth = $.hasOwnPicture(kind);
            $.thingsCreated++;
            let index = "b" + $.thingsCreated;
            let isMiniboss = $.things?.length;
            let shotSpeed = 0;
            if (isMiniboss == 0) {
                shotSpeed = $.thingsCreated + 20000;
            } else {
                shotSpeed = $.thingsCreated + 10000;
            }
            if (kind == Kind.Puddle) {
                shotSpeed = 322;
            }
            $.thingSymbol = "ball";
            if (kind == Kind.EnemyShot) {
                $.thingSymbol = "bullet1";
                depth = false;
            }
            if (depth) {
                $.thingSymbol = "emptyz";
            }
            safe($.things)[isMiniboss] = $.attachMovie($.thingSymbol, index, shotSpeed);
            let thing = $.things?.[isMiniboss];
            safe(thing).maxHp = safe(thing).hp = $.healthByKind?.[kind];
            if (kind == Kind.Pickup && loc6 > 0.04) {
                while ($.getAlignedDistance(xOrTemp, yOrTemp, 320, 280, 1000) && !$.getDistanceWithin(xOrTemp * 0.5 + 160, yOrTemp, 320, 280, 100)) {
                    $.findFreeSpot(xOrTemp, yOrTemp, 20);
                    xOrTemp = $.vectorX;
                    yOrTemp = $.vectorY;
                }
            }
            safe(thing).index = $.thingsCreated;
            safe(thing).positionX = xOrTemp;
            safe(thing).positionY = yOrTemp;
            safe(thing).angle = angle;
            safe(thing).mass = $.massByKind?.[kind];
            safe(thing).shooterKind = shooterKind;
            switch (shooterKind) {
                case Kind.StoneGrimace:
                    // BUG OF THE ORIGINAL: The `break` is missing. Effect: The shots of the stone faces make the sound of the other
                    // monsters as well.
                    if (settings.fixBugs) {
                        _root.playSound("stoneshoot" + random(3) + ".wav");
                        break;
                    } else {
                        _root.playSound("stoneshoot" + random(3) + ".wav");
                    }
                case Kind.Spitty:
                case Kind.Boil:
                case Kind.Pooter:
                case Kind.Gusher:
                case Kind.Leaper:
                case Kind.Gemini:
                    _root.playSound("bloodshoot" + random(3) + ".wav");
                    break;
                case Kind.Lump:
                    _root.playSound("meatheadshoot" + $.roomFrame % 3 + ".wav");
                    break;
                case Kind.Loki:
                    _root.playSound("Cute_Grunt_" + random(3) + ".mp", 100);
                    break;
                case Kind.Horf:
                case Kind.Maw:
                    _root.playSound("Shakey_Kid_Roar_" + random(3) + ".mp", 100);
                    break;
                case Kind.Famine:
                case Kind.Pestilence:
                case Kind.War:
                case Kind.Death:
                    _root.playSound("Monster_Grunt_0_" + $.getGruntLetter() + ".mp", 100);
                    break;
                case Kind.Baby:
                    _root.playSound("Floaty_Baby_Roar_" + random(3) + ".mp", 85);
            }
            safe(thing).pushX = safe(thing).velocityX = velocityX + Math.random() * 0.01;
            // BUG OF THE ORIGINAL: `xb` a second time instead of `yb`, copied from the line above. Effect: What is created while other
            // things die gets its vertical speed added to the horizontal one, and its vertical speed becomes "not a number". Somebody has
            // seen that and mended it for shards and gibs: `updatePhysics` gives them 0.7 of the first speed then.
            if (settings.fixBugs) {
                safe(thing).pushY = safe(thing).velocityY = velocityY + Math.random() * 0.01;
            } else {
                safe(thing).pushX = safe(thing).velocityY = velocityY + Math.random() * 0.01;
            }
            safe(thing).kind = kind;
            safe(thing).index = $.thingsCreated;
            if (depth) {
                $.attachPicture(thing, Math.round(kind));
            } else {
                thing?.gotoAndStop?.(kind);
            }
            safe(thing).sca = 1;
            safe(thing).frame = $.roomFrame;
            safe(thing).splatColor = 0;
            safe(thing).isTangible = true;
            safe(thing).wallHitCount = 1;
            safe(thing).actsWhileAppearing = !(thing?.kind > 5) || thing?.kind == Kind.LarryJr || thing?.kind == Kind.Monstro || thing?.kind == Kind.Puddle || thing?.kind == Kind.Gurdy || thing?.kind == Kind.MonstroII || thing?.kind == Kind.Chub || thing?.kind == Kind.Mom || thing?.kind == Kind.Dople || thing?.kind == Kind.Scolex || !(thing?.kind < 72) && !(thing?.kind > 77) || thing?.kind == Kind.MomsHeart || thing?.kind == Kind.Satan;
            safe(thing).miniBossLevel = thing?.kind > 45 && thing?.kind < 53;
            if (!_root.roomsSetUp?.[_root.currentRoom]) {
                if (kind > 9 && kind != Kind.Fly && kind != Kind.AttackFly && kind != Kind.Monstro && kind != Kind.Chub && kind != Kind.Puddle && kind != Kind.MrMaw && kind != Kind.Gurdy && kind != Kind.Crosshair && kind != Kind.StoneGrimace && kind != Kind.LarryJr && kind != Kind.MonstroII && kind != Kind.Poky && kind != Kind.Mom && $.roomFrame < 10 && !thing?.miniBossLevel && kind < 62) {
                    safe(thing).isChampion = random(20) == 0;
                }
            }
            xOrTemp = kind == Kind.Knight || kind == Kind.Leech || kind == Kind.Dople || kind == Kind.Eye;
            if (kind == Kind.Mulligan || kind == Kind.Host || kind == Kind.BoomFly || kind == Kind.Maw || kind == Kind.Globin || xOrTemp) {
                if (either(either(loc6, random(21) == 0 && !xOrTemp), random(25) == 0)) {
                    safe(thing).variant = 2;
                } else {
                    safe(thing).variant = 1;
                }
                if (xOrTemp && thing?.variant == 2) {
                    safe(thing).hp *= 1.25;
                    safe(thing).maxHp = thing?.hp;
                    if (_root.floorNumber < 9) {
                        safe(thing).hasVariantDrop = true;
                    }
                }
            }
            if (kind == Kind.TheFallen) {
                if (loc6) {
                    safe(thing).variant = 2;
                    safe(thing).hp *= 1.1;
                    safe(thing).maxHp = thing?.hp;
                    velocityX = ["Isaac", "Magdalena", "Cain", "Judas", "XXX", "Eve"];
                    $.showTitle(velocityX?.[_root.character] + " vs " + "Krampus");
                } else {
                    safe(thing).variant = 1;
                }
            }
            if (kind == Kind.Clotty) {
                if ($.bossVariant || loc6) {
                    safe(thing).variant = 2;
                } else {
                    safe(thing).variant = 1;
                }
            }
            xOrTemp = [];
            if (_root.unlocks?.[Unlock.Judas] || _root.currentRoom % 4 == 0) {
                switch (kind) {
                    case Kind.Fistula:
                    case Kind.FistulaMedium:
                    case Kind.FistulaSmall:
                        if (!$.bossVariantDecided || $.roomBossVariant) {
                            $.bossVariantDecided = true;
                            xOrTemp = [15];
                        }
                        break;
                    case Kind.MonstroII:
                        if (!$.bossVariant) {
                            xOrTemp = [14];
                        }
                        break;
                    case Kind.Peep:
                        xOrTemp = [12, 13];
                        break;
                    case Kind.Gurdy:
                        xOrTemp = [11];
                        break;
                    case Kind.Chub:
                        if ((!$.bossVariantDecided || $.roomBossVariant) && !$.bossVariant) {
                            $.bossVariantDecided = true;
                            xOrTemp = [8, 9];
                        }
                        break;
                    case Kind.LarryJr:
                        if (!$.bossVariantDecided || $.roomBossVariant) {
                            $.bossVariantDecided = true;
                            xOrTemp = [3, 7];
                        }
                        break;
                    case Kind.DukeOfFlies:
                        xOrTemp = [5, 6];
                        break;
                    case Kind.Gemini:
                        if (($.i == 0 || $.roomBossVariant) && !$.bossVariant) {
                            xOrTemp = [3, 4];
                        }
                        break;
                    case Kind.Monstro:
                        xOrTemp = [1, 2];
                }
            }
            if (xOrTemp?.length > 0 && ($.roomFrame < 40 || $.roomBossVariant)) {
                if ($.roomBossVariant) {
                    if (eq(xOrTemp?.[0], $.roomBossVariant) || eq(xOrTemp?.[1], $.roomBossVariant)) {
                        safe(thing).championType = $.roomBossVariant;
                    }
                } else {
                    if (_root.unlocks?.[Unlock.EverythingIsTerrible]) {
                        yOrTemp = random(5);
                    } else {
                        yOrTemp = random(10);
                    }
                    if (!(yOrTemp > xOrTemp?.length)) {
                        $.roomBossVariant = safe(thing).championType = xOrTemp?.[yOrTemp];
                    }
                }
            }
            if (thing?.championType) {
                $.updateTint(thing);
                safe(thing).isChampion = false;
                switch (thing?.championType) {
                    case 14:
                        safe(thing)._xscale = safe(thing)._yscale = 80;
                        break;
                    case 12:
                        safe(thing)._xscale = safe(thing)._yscale = 85;
                        break;
                    case 9:
                        safe(thing).maxHp *= 0.85;
                        safe(thing).hp *= 0.85;
                        safe(thing)._xscale = safe(thing)._yscale = 85;
                        break;
                    case 5:
                        safe(thing).splatColor = 30;
                        break;
                    case 3:
                        safe(thing).splatColor = 30;
                        break;
                    case 1:
                        if (!$.bossVariantDecided) {
                            $.i--;
                            $.bossVariantDecided = true;
                        }
                        safe(thing)._xscale = safe(thing)._yscale = 75;
                        safe(thing).maxHp *= 0.45;
                        safe(thing).hp *= 0.45;
                        break;
                    case 11:
                        safe(thing)._xscale = safe(thing)._yscale = 111;
                        break;
                    case 2:
                    case 6:
                    case 4:
                    case 8:
                    case 15:
                        safe(thing).maxHp *= 1.25;
                        safe(thing).hp *= 1.25;
                        safe(thing)._xscale = safe(thing)._yscale = 115;
                        break;
                    case 7:
                        safe(thing).maxHp *= 1.45;
                        safe(thing).hp *= 1.45;
                        safe(thing)._xscale = safe(thing)._yscale = 115;
                }
            }
            if (thing?.isChampion) {
                $.updateTint(thing);
                safe(thing).hp *= 2;
                safe(thing)._xscale *= 1.15;
                safe(thing)._yscale *= 1.15;
            }
            safe(thing).isInvulnerable = thing?.kind == Kind.StoneGrimace || thing?.kind == Kind.Poky;
            switch (kind) {
                case Kind.Sloth:
                    safe(thing).splatColor = 30;
                    break;
                case Kind.Peep:
                    _root.peepEyeState = 1;
                    break;
                case Kind.Envy:
                    safe(thing).splitLevel = 0;
                    break;
                case Kind.FistulaMedium:
                    thing?.sprite?.gotoAndStop?.(7);
                    break;
                case Kind.FistulaSmall:
                    thing?.sprite?.gotoAndStop?.(10);
                    break;
                case Kind.Pestilence:
                    safe(thing).splatColor = 30;
                    safe(thing).passesThroughEnemies = true;
                    break;
                case Kind.Scolex:
                    safe(thing).wormSegment = 1;
                    safe(thing).passesThroughEnemies = true;
                    break;
                case Kind.MomsHeart:
                    _root.playSound("Mom_Vox_Filtered_Isaac_" + random(3) + ".mp");
                    safe($.player).positionX = 320;
                    safe($.player).positionY = 370;
                    thing?.sprite?.gotoAndStop?.(4);
                    safe(thing).retreatTimer = 100;
                    safe(thing).waveIndex = 0;
                    safe(thing).fire = 0;
                case Kind.Fred:
                case Kind.Eye:
                case Kind.Lump:
                    safe(thing).aimX = thing?.positionX;
                    safe(thing).aimY = thing?.positionY;
                    break;
                case Kind.Leech:
                    safe(thing).isFlying = true;
                case Kind.Spitty:
                case Kind.Charger:
                case Kind.Maggot:
                    safe(thing).ignoresEnemies = true;
                    break;
                case Kind.Mom:
                    safe(thing).variant = 1;
                    if (_root.heldPillOrCard != Card.TheHighPriestess) {
                        safe($.player).positionX = 320;
                        safe($.player).positionY = 370;
                    }
                    safe(thing).splatColor = 0;
                    safe(thing).passesThroughEnemies = true;
                    thing?.sprite?.gotoAndStop?.(1);
                    break;
                case Kind.StoneGrimace:
                    safe(thing).aimX = thing?.positionX;
                    safe(thing).aimY = thing?.positionY;
                    safe(thing).tileIndex = $.getTileAt(thing?.positionX, thing?.positionY);
                    safe($.tileValues)[thing?.tileIndex] = 3;
                    break;
                case Kind.Guts:
                    safe(thing).passesThroughEnemies = true;
                    break;
                case Kind.Baby:
                    safe(thing).teleportCharge = 0;
                    safe(thing).isFlying = true;
                    break;
                case Kind.Crosshair:
                    safe(thing).isTangible = false;
                    break;
                case Kind.Gurdy:
                    safe(thing).positionY += 25;
                    safe(thing).aimX = thing?.positionX;
                    safe(thing).aimY = thing?.positionY;
                    safe($.player).positionX = 320;
                    safe($.player).positionY = 400;
                    break;
                case Kind.Brain:
                    safe(thing).ignoresEnemies = true;
                    safe(thing).creepBrightness = random(4) * 0.06 + 0.9;
                    break;
                case Kind.Puddle:
                    safe(thing).ignoresWalls = true;
                    safe(thing).nod = true;
                    safe(thing).isTangible = false;
                    break;
                case Kind.Boil:
                    safe(thing).hppp = 0;
                    if (!loc6) {
                        safe(thing).hp = 7;
                    }
                    safe(thing).aimX = thing?.positionX;
                    safe(thing).aimY = thing?.positionY;
                    break;
                case Kind.BoomFly:
                    safe(thing).isFlying = true;
                    break;
                case Kind.Familiar:
                    safe(thing).lastActionFrame = 0;
                    break;
                case Kind.Chub:
                    safe(thing).aloneTimer = 0;
                    safe(thing).trailX = [thing?.positionX];
                    safe(thing).trailY = [thing?.positionY];
                    break;
                case Kind.Bomb:
                    safe(thing).lastActionFrame = $.roomFrame;
                    safe(thing).splatColor = -10;
                    break;
                case Kind.Mulligan:
                    safe(thing).rejectedSpotCount = 0;
                    break;
                case Kind.Pickup:
                    safe(thing).hitsOnlyPlayer = true;
                    safe(thing).isTangible = false;
                    thing?.sprite?.gotoAndStop?.(Math.max(1, Math.round(loc6 * 100 - 0.499)));
                    if (thing?.sprite?._currentframe == 11 || thing?.sprite?._currentframe == 16) {
                        thing?.sprite?.prevFrame?.();
                    }
                    xOrTemp = Math.round(loc6 * 1000000000) - Math.round(loc6 * 10000000) * 100;
                    if ($.roomFrame > 10) {
                        switch (thing?.sprite?._currentframe) {
                            case 5:
                            case 6:
                                _root.playSound("Chest_Drop.mp", 100);
                        }
                    }
                    if (thing?.sprite?._currentframe == 31) {
                        thing?.sprite?.gotoAndStop?.(8);
                        safe(thing).subtype = 1;
                    }
                    if (thing?.sprite?._currentframe == 32) {
                        thing?.sprite?.gotoAndStop?.(8);
                        safe(thing).subtype = 2;
                    }
                    if (thing?.sprite?._currentframe == 33) {
                        thing?.sprite?.gotoAndStop?.(8);
                        safe(thing).subtype = 10;
                    }
                    if (xOrTemp > 0) {
                        safe(thing).subtype = xOrTemp;
                    } else {
                        if (thing?.sprite?._currentframe == 7) {
                            safe(thing).subtype = random(6) + 1;
                        }
                        if (thing?.sprite?._currentframe == 30) {
                            thing?.sprite?.gotoAndStop?.(7);
                            loc6 = 0;
                            safe(thing).subtype = random(22) + 7;
                        }
                        if (thing?.sprite?._currentframe == 2 || thing?.sprite?._currentframe == 1 || thing?.sprite?._currentframe == 4) {
                            xOrTemp = [0, 2, 20, 0, 7];
                            if (random(xOrTemp?.[thing?.sprite?._currentframe]) == 0) {
                                safe(thing).subtype = 2;
                            } else {
                                safe(thing).subtype = 1;
                            }
                            if (thing?.sprite?._currentframe == 4 && random(10) == 0) {
                                safe(thing).subtype = 3;
                            }
                            if (thing?.sprite?._currentframe == 1 && either(random(10) == 0, random(16) == 0 && _root.character == Character.Eve)) {
                                safe(thing).subtype = 3;
                            }
                        }
                    }
                    if (thing?.sprite?._currentframe != 8) {
                        thing?.sprite?.sprite?.gotoAndStop?.(3);
                    }
                    if (!(Math.round(loc6 * 100) < 15) && Math.round(loc6 * 100) < 20) {
                        if (loc6 > 0.1500000001) {
                            thing?.sprite?.sprite?.gotoAndStop?.(Math.round((loc6 - 0.1500499) * 1000));
                        } else if ($.isDevilRoom) {
                            if (random(5) == 0) {
                                thing?.sprite?.sprite?.gotoAndStop?.(11);
                            } else {
                                thing?.sprite?.sprite?.gotoAndStop?.(9 + random(2));
                            }
                        } else {
                            for (xOrTemp = -1; !$.shopGoodsLeft?.[xOrTemp]; xOrTemp = random(7)) {
                            }
                            if (xOrTemp == 4 || xOrTemp == 3) {
                                $.goodsWithoutItem = -100;
                            } else {
                                $.goodsWithoutItem++;
                            }
                            if (either($.goodsWithoutItem > 1, $.goodsWithoutItem == 1 && random(3) == 0)) {
                                xOrTemp = 3;
                                $.goodsWithoutItem = -100;
                            }
                            safe($.shopGoodsLeft)[xOrTemp] = false;
                            if (xOrTemp == 4) {
                                xOrTemp = 3;
                            } else if (xOrTemp > 4) {
                                xOrTemp += 6;
                            }
                            $.debugMessage += " " + xOrTemp;
                            thing?.sprite?.sprite?.gotoAndStop?.(xOrTemp + 1);
                            safe(thing).canBeOnSale = true;
                            if (thing?.sprite?.sprite?._currentframe == 3) {
                                safe(thing).subtype = random(15) + 1;
                            }
                            if (thing?.sprite?.sprite?._currentframe == 13) {
                                safe(thing).subtype = 3;
                            }
                        }
                        if (thing?.canBeOnSale && random(5) == 0 && !$.isSaleUsed && (thing?.sprite?.sprite?._currentframe < 5 || thing?.sprite?.sprite?._currentframe == 12 || thing?.sprite?.sprite?._currentframe == 13)) {
                            $.isSaleUsed = true;
                            thing?.sprite?.sprite?.gotoAndStop?.(thing?.sprite?.sprite?._currentframe + 4);
                        }
                        if (thing?.sprite?.sprite?._currentframe == 3 || thing?.sprite?.sprite?._currentframe == 7) {
                            thing?.sprite?.sprite?.sprite?.gotoAndStop?.(thing?.subtype);
                        }
                        if (thing?.sprite?.sprite?._currentframe == 13 || thing?.sprite?.sprite?._currentframe == 17) {
                            thing?.sprite?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.(3);
                        }
                        if (thing?.sprite?.sprite?._currentframe == 4 || !(thing?.sprite?.sprite?._currentframe < 8) && thing?.sprite?.sprite?._currentframe < 12) {
                            _root.current = thing;
                            if (!(loc6 < 0.1504) && loc6 < 0.4) {
                                safe(thing).item = Math.round((loc6 - 0.15 - thing?.sprite?.sprite?._currentframe * 0.001) * 1000000);
                            } else {
                                safe(thing).item = $.pickItem();
                            }
                            thing?.sprite?.sprite?.sprite?.gotoAndStop?.(thing?.item);
                        }
                    } else if (loc6 > 0.09 && loc6 < 0.2) {
                        if (loc6 > 0.1 && loc6 < 0.4) {
                            safe(thing).item = Math.round((loc6 - 0.1) * 10000);
                        } else {
                            safe(thing).item = $.pickItem();
                        }
                        thing?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.(thing?.item);
                    }
                    safe(thing).aimX = thing?.positionX;
                    safe(thing).aimY = thing?.positionY;
                    if (thing?.sprite?._currentframe == 8) {
                        if (thing?.subtype == 10) {
                            thing?.sprite?.sprite?.gotoAndStop?.(41);
                        } else if (thing?.subtype == 1) {
                            thing?.sprite?.sprite?.gotoAndStop?.(32);
                        } else if (thing?.subtype > 1) {
                            thing?.sprite?.sprite?.gotoAndStop?.(36);
                        }
                    }
                    break;
                case Kind.Sucker:
                case Kind.Fly:
                case Kind.Pooter:
                case Kind.AttackFly:
                case Kind.Moter:
                    safe(thing).hasFlyMovement = true;
                    thing?.sprite?.sprite?.sprite?.gotoAndPlay?.(random(2) + 1);
                    safe(thing).driftX = safe(thing).driftY = 0;
                    break;
                case Kind.Horf:
                    break;
                case Kind.Rubble:
                case Kind.Gib:
                    if (kind == Kind.Gib) {
                        let isOwnPicture = new flash.geom.Transform(thing);
                        safe(isOwnPicture).colorTransform = $.stainColor;
                    }
                    safe(thing).aimY = thing?.velocityY;
                    safe(thing).isTangible = false;
                    safe(thing?.sprite)._rotation = random(360);
                    safe(thing).fallAcceleration = 1.3;
                    if (kind == Kind.Rubble) {
                        safe(thing).splatColor = 10;
                    } else {
                        safe(thing).splatColor = 0;
                    }
                    safe(thing).fallSpeed = -random(30) + 5;
                    safe(thing).heightOffset = -23;
                    break;
                case Kind.EnemyShot:
                    safe(thing).heightOffset = -23;
                    safe(thing).isProjectile = true;
                    safe(thing).hitsOnlyPlayer = true;
                    safe(thing).splatColor = 0;
                    safe(thing).fallSpeed = $.getRandomOffset() * 0.2;
                    break;
                case Kind.Tear:
                    safe(thing).heightOffset = -23;
                    safe(thing).splatColor = 10;
                    safe(thing).fallSpeed = $.getRandomOffset() * 0.2;
                    if ($.familiarTearKind) {
                        safe(thing).babyKind = $.familiarTearKind;
                        safe(thing).damage = 3.5;
                        if ($.familiarTearKind == 5) {
                            safe(thing).damage = 3;
                            $.attachPicture(thing, 500);
                            safe(thing?.sprite)._xscale = 80;
                            safe(thing?.sprite)._yscale = thing?.sprite?._xscale;
                            safe(thing).splatColor = 0;
                            safe(thing).fallSpeed = 1.2;
                        } else if ($.familiarTearKind == 2) {
                            safe(thing).damage = 5;
                            $.attachPicture(thing, 500);
                            safe(thing?.sprite)._xscale = 106;
                            safe(thing?.sprite)._yscale = thing?.sprite?._xscale;
                            safe(thing).splatColor = 0;
                        } else if ($.familiarTearKind == 3) {
                            $.setTint(thing, 0.95, 0.8, 0.6, -150, -150, -150);
                        } else if ($.familiarTearKind == 4) {
                            $.setTint(thing, 0.4, 0.15, 0.38, 71, 0, 116);
                            safe(thing).fallSpeed -= 3;
                        }
                        $.familiarTearKind = undefined;
                    } else {
                        safe(thing).damage = $.getTearDamage();
                        if ($.itemCounts?.[Item.BloodOfTheMartyr] || $.hasDevilPower || $.demonForm > 0 || thing?.damage > 5.5 && !$.itemCounts?.[Item.ChocolateMilk] || $.itemCounts?.[Item.WhoreOfBabylon]) {
                            $.attachPicture(thing, 500);
                            safe(thing?.sprite)._xscale = 90;
                            safe(thing?.sprite)._yscale = thing?.sprite?._xscale;
                            safe(thing).splatColor = 0;
                        } else if ($.itemCounts?.[Item.OuijaBoard]) {
                            $.setTint(thing, 1.5, 2, 2, 0, 0, 0);
                        } else if ($.itemCounts?.[Item.ALumpOfCoal]) {
                            $.setTint(thing, 0.2, 0.09, 0.065, 0, 0, 0);
                        } else if ($.itemCounts?.[Item.TheCommonCold]) {
                            safe(thing).splatColor = 30;
                            $.setTint(thing, 0.5, 0.97, 0.5, 0, 0, 0);
                        } else if ($.itemCounts?.[Item.TheParasite]) {
                            $.setTint(thing, 0.9, 0.3, 0.08, 0, 0, 0);
                        } else if ($.itemCounts?.[Item.TheSmallRock]) {
                            $.setTint(thing, 0.4, 0.4, 0.4, 50, 50, 50);
                        } else if ($.itemCounts?.[Item.MomsContacts]) {
                            safe(thing).splatColor = 0;
                            $.setTint(thing, 1.25, 0.05, 0.15, 0, 0, 0);
                        } else if ($.itemCounts?.[Item.SpiderBite]) {
                            $.setTint(thing, 2, 2, 2, 50, 50, 50);
                        } else if ($.itemCounts?.[Item.ChocolateMilk]) {
                            $.setTint(thing, 0.33, 0.18, 0.18, 66, 40, 40);
                        } else if ($.itemCounts?.[Item.NumberOne]) {
                            $.setTint(thing, 1, 1, 0, 45, 15, 0);
                            safe(thing).splatColor = 20;
                            safe(thing).isNumberOneTear = true;
                        } else if ($.itemCounts?.[Item.SpoonBender]) {
                            $.setTint(thing, 0.4, 0.15, 0.38, 71, 0, 116);
                        }
                        if ($.itemCounts?.[Item.ALumpOfCoal]) {
                            safe(thing).growTimer = 0;
                            safe(thing?.sprite)._xscale -= 15;
                            safe(thing?.sprite)._yscale -= 15;
                        }
                        if ($.itemCounts?.[Item.OuijaBoard]) {
                            safe(thing)._alpha = 50;
                        }
                        if ($.itemCounts?.[Item.NumberOne]) {
                            safe(thing).heightOffset += 13;
                        } else if (_root.character == Character.Cain) {
                            safe(thing).heightOffset += 6;
                        }
                    }
                    safe(thing).nuts = 0.2;
                    safe(thing).direction = Math.abs(thing?.velocityX) < Math.abs(thing?.velocityY);
                    safe(thing).alreadyHit = [];
                    safe(thing).isProjectile = true;
                    if (!thing?.babyKind) {
                        if ($.itemCounts?.[Item.MyReflection]) {
                            safe(thing).velocityX *= 1.6;
                            safe(thing).velocityY *= 1.6;
                        }
                        safe(thing).heightOffset -= ($.itemCounts?.[Item.MagicMushroom] - $.itemCounts?.[Item.MiniMush] + $.itemCounts?.[Item.MomsHeels] + $.itemCounts?.[Item.MomsLipstick] + $.itemCounts?.[Item.MomsUnderwear]) * 5;
                        if ($.itemCounts?.[Item.MaxsHead] || $.hasDevilPower && $.itemCounts?.[Item.BloodOfTheMartyr] || $.itemCounts?.[Item.MagicMushroom]) {
                            safe(thing).damage *= 1.5;
                        }
                        xOrTemp = $.itemCounts?.[Item.MagicMushroom] + $.itemCounts?.[Item.MomsHeels] + $.itemCounts?.[Item.MomsLipstick] + $.itemCounts?.[Item.MomsUnderwear] + $.itemCounts?.[Item.MiniMush] * 3 + $.itemCounts?.[Item.TheHalo] + $.itemCounts?.[Item.MomsContacts] + $.itemCounts?.[Item.OddMushroomLarge];
                        xOrTemp *= 0.5;
                        safe(thing).fallSpeed -= xOrTemp;
                        safe(thing).heightOffset -= xOrTemp * 0.5;
                        _root.tearRange = -thing?.fallSpeed * 5 - thing?.heightOffset;
                    }
                    xOrTemp = 0.7 + thing?.damage * 0.04 + Math.sqrt(thing?.damage) * 0.15;
                    if ($.tearCharge && !thing?.babyKind) {
                        xOrTemp -= ($.tearCharge - 1) * 0.13;
                    }
                    safe(thing?.sprite)._xscale *= xOrTemp;
                    safe(thing?.sprite)._yscale = thing?.sprite?._xscale;
                    break;
                case Kind.Gusher:
                    safe(thing).isGusher = !loc6;
                    break;
                case Kind.Gaper:
                    safe(thing).isHunting = !loc6;
                    safe(thing).isGusher = random(3) == 0;
            }
            if (kind == Kind.Mom) {
                thing?.sprite?.gotoAndStop?.(1);
            }
            return thing;
        };
        /**
         * Creates an effect that nothing can collide with, like blood splashes or hearts, and returns it. Creep (bloo) goes into the
         * layer of its own.
         */
        $.createEffect = function createEffect(effect: string, posX: number, posY: number, angle: number, scalePercent: number, depth: number): Thing {
            $.hasCreatedEffect = true;
            $.effectsCreated++;
            $.effectName = "p" + $.effectsCreated;
            $.tmp0 = $.effects?.length;
            if (depth == undefined) {
                depth = $.effectsCreated + 100000;
            }
            if (effect == "bloo") {
                safe($.effects)[$.tmp0] = $.creepLayer?.attachMovie?.(effect, $.effectName, depth);
            } else {
                safe($.effects)[$.tmp0] = $.attachMovie(effect, $.effectName, depth);
            }
            safe($.effects?.[$.tmp0])._x = posX;
            safe($.effects?.[$.tmp0])._y = posY;
            if (angle) {
                safe($.effects?.[$.tmp0])._rotation = angle;
            }
            if (scalePercent) {
                safe($.effects?.[$.tmp0])._xscale = safe($.effects?.[$.tmp0])._yscale = scalePercent;
            }
            $.effects?.[$.tmp0]?.stop?.();
            return $.effects?.[$.tmp0];
        };
        /** Returns its argument. Never called. */
        $.returnUnchanged = function returnUnchanged(value: unknown): unknown {
            return value;
        };
        /** Random number from -0.5 to 0.5. */
        $.getRandomOffset = function getRandomOffset(): number {
            return Math.random() - 0.5;
        };
        /** Brings an angle in degrees into the range from -180 to 180. */
        $.normalizeAngle = function normalizeAngle(angle: number): number {
            while (angle > 180) {
                angle -= 360;
            }
            while (angle < -180) {
                angle += 360;
            }
            return angle;
        };
        /** The same without the difference between a direction and its opposite. Never called. */
        $.getHalfAngle = function getHalfAngle(deltaX: number, deltaY: number): number {
            $.tmp0 = Math.atan(-deltaX / deltaY) / 3.141592653589793 * 180 + 90;
            if (!(deltaY < 0)) {
                $.tmp0 += 180;
            }
            return $.tmp0;
        };
        /**
         * Splits the vector (x, y) into a part along the axis and a part along the other direction and returns the factor of the axis
         * (Cramer's rule).
         */
        $.getComponentAlong = function getComponentAlong(x: number, y: number, axisX: number, axisY: number, otherX: number, otherY: number): number {
            return (x * otherY - y * otherX) / (axisX * otherY - otherX * axisY);
        };
        /** Limits a value to the range from -limit to limit. */
        $.clampMagnitude = function clampMagnitude(value: number, limit: number): number {
            if (value > limit) {
                value = limit;
            } else if (value < -limit) {
                value = -limit;
            }
            return value;
        };
        /** Length of a vector, at least 0.001 so that one can divide by it. */
        $.getVectorLength = function getVectorLength(deltaX: number, deltaY: number): number {
            deltaX = deltaX * deltaX + deltaY * deltaY;
            if (deltaX > 0) {
                deltaX = Math.sqrt(deltaX);
            } else {
                deltaX = 0.001;
            }
            return deltaX;
        };
        /**
         * Distance between two points if they are nearly in the same row or column (less than half a tile) and closer than limit,
         * otherwise undefined. The difference is left in $.vectorX and $.vectorY.
         */
        $.getAlignedDistance = function getAlignedDistance(fromX: number, fromY: number, toX: number, toY: number, limit: number): number | undefined {
            $.vectorX = fromX - toX;
            $.vectorY = fromY - toY;
            if (either(Math.abs($.vectorX) < $.halfTileSize, Math.abs($.vectorY) < $.halfTileSize)) {
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                if ($.distance < limit) {
                    return $.distance;
                }
            }
        };
        /**
         * Distance between two points if it is less than limit, otherwise undefined. The difference is left in $.vectorX and $.vectorY,
         * the distance in $.distance.
         */
        $.getDistanceWithin = function getDistanceWithin(fromX: number, fromY: number, toX: number, toY: number, limit: number): number | undefined {
            $.vectorX = fromX - toX;
            if (Math.abs($.vectorX) < limit) {
                $.vectorY = fromY - toY;
                if (Math.abs($.vectorY) < limit) {
                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                    if ($.distance < limit) {
                        return $.distance;
                    }
                }
            }
        };
        /** Shows one of 72 frames for the direction of a clip. Never called. */
        $.showAngleFrame = function showAngleFrame(clip: MovieClip, angle: number): void {
            angle += clip?._rotation;
            for (angle += 45; angle > 360; angle -= 360) {
            }
            while (angle < 0) {
                angle += 360;
            }
            clip?.gotoAndStop?.(Math.round(angle / 360 * 72) + 1);
        };
        /**
         * Step of the path search: gives a tile that was not visited its (negative) distance and adds it to the next ones. Tiles that
         * slow down count as 7 steps.
         */
        $.visitPathTile = function visitPathTile(tile: number, cost: number): void {
            if (!($.current?.pathGrid?.[tile] < 0) && $.current?.pathGrid?.[tile] < 1) {
                if ($.current?.pathGrid?.[tile] == 0) {
                    cost--;
                } else {
                    cost -= 7;
                }
                safe($.current?.pathGrid)[tile] = cost;
                $.nextFrontier?.push?.(tile);
            }
        };
        /**
         * Remembers the tile as the next step of the path if it is nearer to the goal than the best one so far. Best value in $.aux3,
         * tile in $.bestPathTile.
         */
        $.considerPathTile = function considerPathTile(tile: number, penalty: number): void {
            if ($.current?.pathGrid?.[tile] + penalty * 3 > $.aux3 && $.current?.pathGrid?.[tile] < 0) {
                $.aux3 = $.current?.pathGrid?.[tile];
                $.bestPathTile = tile;
            }
        };
        /** Limits the free area around $.current by a solid tile next to it. Never called. */
        $.limitByTile = function limitByTile(tile: number): void {
            if ($.tileValues?.[tile] != 0) {
                $.getTilePosition(tile);
                if (Math.abs($.vectorX) > 0 && Math.abs($.vectorY) > 0) {
                    if (Math.abs($.vectorX - $.current?.positionX) < $.tileSize * 0.8 && Math.abs($.vectorY - $.current?.positionY) < $.tileSize * 0.8) {
                        if ($.vectorX < $.current?.positionX) {
                            $.mapMinX = $.vectorX + $.tileSize * 0.8;
                        } else {
                            $.drawMatrix = $.vectorX - $.tileSize * 0.8;
                        }
                        // BUG OF THE ORIGINAL: The place from top to bottom is compared with the one from left to right: `trg.xp` instead
                        // of `trg.yp`. Effect: None in the game: nothing calls this function.
                        if ($.vectorY < (settings.fixBugs ? $.current?.positionY : $.current?.positionX)) {
                            $.mapMinY = $.vectorY + $.tileSize * 0.8;
                        } else {
                            $.mapMaxY = $.vectorY - $.tileSize * 0.8;
                        }
                    }
                }
            }
        };
        /**
         * Starts the death of Mom, of her heart or of Satan once: the sound, the red flash (bossDeathTimer) and 100 damage for
         * everything in the room.
         */
        $.killMom = function killMom(): void {
            if ($.bossDeathTimer != 100) {
                for ($.j of keys($.things)) {
                    $.bossDeathTimer = 100;
                    if (_root.floorNumber == 6) {
                        _root.playSound("Mom_Vox_Death_" + random(2) + ".mp");
                    } else if (_root.floorNumber == 9) {
                    } else {
                        _root.playSound("Mom_Vox_Filtered_Death_1.mp");
                    }
                    if ($.current?.kind != Kind.MomsHeart) {
                        $.hurtThing($.things?.[$.j], 100);
                    }
                }
            }
            safe($.momsHeart)._visible = false;
        };
        /**
         * Deals damage to a thing. Bosses made of several parts share it. Handles exceptions of single enemies, healing by items after a
         * kill, and what happens at the end of the health: some enemies turn into another one instead of dying. Eternal enemies take
         * more damage the longer the fight lasts.
         */
        $.hurtThing = function hurtThing(thing: Thing, damage: number): void {
            if (eq(thing, $.momsHeart)) {
                safe($.momsHeart).retreatTimer -= 3;
            }
            if (thing?.kind == Kind.Mom) {
                if (damage > 10 + random(20)) {
                    if (!($.lastBossSoundFrame + 25 + random(30) > $.roomFrame)) {
                        $.lastBossSoundFrame = $.roomFrame;
                        _root.playSound("Mom_Vox_Hurt_" + random(4) + ".mp");
                    }
                }
            }
            if (eq(thing, $.momsHeart)) {
                if (damage > 10 + random(20)) {
                    if (!($.lastBossSoundFrame + 25 + random(30) > $.roomFrame)) {
                        $.lastBossSoundFrame = $.roomFrame;
                        _root.playSound("Mom_Vox_Filtered_Hurt_" + random(4) + ".mp");
                    }
                }
            }
            if (thing?.lastWanderFrame + 2 > $.roomFrame && random(5) == 0) {
                safe(thing).aimX = thing?.positionX;
                safe(thing).aimY = thing?.positionY;
            }
            if (!thing?.isEnding) {
                if (thing?.kind == Kind.Boil) {
                    safe(thing).hppp = 0;
                }
                if (thing?.kind == Kind.Baby) {
                    safe(thing).teleportCharge = 20;
                }
                if (thing?.isInvulnerable) {
                    damage = 0;
                }
                if (thing?.kind == Kind.Scolex) {
                    if (thing?.wormSegment == 1 && thing?.sprite?._currentframe == 8) {
                        thing = $.scolexSegments?.[6];
                    } else if (thing?.wormSegment != 6) {
                        damage = 0;
                        safe($.lowerThing).isEnding = false;
                    } else {
                        damage *= 5;
                    }
                }
                if (thing?.kind == Kind.Host && thing?.variant != 2) {
                    safe(thing).fire = Math.min(10, thing?.fire + damage);
                    if (damage > 10) {
                        safe(thing?.sprite?.t)._visible = true;
                        thing?.sprite?.t?.t?.gotoAndPlay?.(1);
                    }
                }
                if (damage > 0 && thing?.maxHp > 0 && !eq(thing, $.player) && (thing?.sprite?.sprite?.isOpen || thing?.kind != Kind.Host || thing?.variant == 2 || $.lowerThing?.meatLevel > 2 || $.lowerThing?.birdType)) {
                    if (thing?.kind == Kind.LarryJr) {
                        if (!thing?.hasFollower) {
                            safe(thing).hasFollower = -1;
                        }
                    } else if (thing?.kind == Kind.Maggot) {
                        safe(thing).aimX = undefined;
                    }
                    if (thing?.kind == Kind.Mom) {
                        for ($.j of keys($.momParts)) {
                            safe($.momParts?.[$.j]).hp -= damage;
                        }
                    } else if (thing?.kind == Kind.Chub) {
                        safe($.chubSegments?.[1]).hp -= damage;
                        safe($.chubSegments?.[2]).hp -= damage;
                        safe($.chubSegments?.[3]).hp -= damage;
                    } else {
                        safe(thing).hp -= damage;
                    }
                    if (thing?.hp < 0) {
                        if ($.isGamekidActive) {
                            if (!$.skipNextKillHeal) {
                                safe($.player).hp += 0.5;
                            }
                            $.skipNextKillHeal = !$.skipNextKillHeal;
                        }
                        if (thing?.poisonTimer > 0) {
                            safe(thing).splatColor = 30;
                        }
                        if (eq(thing, $.momsHeart)) {
                            $.killMom();
                        }
                        if (thing?.kind == Kind.Satan && thing?.satanPhase > 3) {
                            $.killMom();
                        }
                        if (!thing?.hasFlyMovement && $.itemCounts?.[Item.CharmOfTheVampire] && !(thing?.kind < 10)) {
                            if (!(_root.killsSinceVampHeal++ < 12) && $.player?.maxHp > 0) {
                                _root.killsSinceVampHeal = 0;
                                safe($.player).hp += 0.5;
                                $.createEffect("hearter", $.player?.positionX, $.player?.positionY - 20, 0, 100, $.player?.drawDepth + 5000);
                                _root.playSound("Vamp_Gulp.mp");
                            }
                        }
                        if (thing?.kind == Kind.Scolex) {
                            for ($.j of keys($.scolexSegments)) {
                                safe($.scolexSegments?.[$.j]).isEnding = true;
                            }
                        } else if (thing?.kind == Kind.Mom) {
                            for ($.j of keys($.momParts)) {
                                safe($.momParts?.[$.j]).isEnding = true;
                                safe($.momParts?.[$.j])._visible = false;
                            }
                            $.killMom();
                        } else if (thing?.kind == Kind.Chub) {
                            _root.playSound("Monster_Roar_2.mp", 50);
                            safe($.chubSegments?.[1]).isEnding = true;
                            safe($.chubSegments?.[2]).isEnding = true;
                            safe($.chubSegments?.[3]).isEnding = true;
                        }
                        if (thing?.kind == Kind.Blastocyst) {
                            thing?.sprite?.gotoAndStop?.(6);
                        } else if (thing?.kind == Kind.BlastocystMedium) {
                            thing?.sprite?.gotoAndStop?.(9);
                        // BUG OF THE ORIGINAL: `!x == 2` instead of `x != 2`: the `!` belongs to `x` alone, and true or false is never
                        // equal to 2. Effect: A clotty never turns into the monster 17 when it dies, a lump of flesh that crawls about and
                        // bleeds. The game has it with its picture and its behaviour, but nobody has ever met it.
                        } else if (thing?.kind == Kind.Clotty && random(2) == 0 && (settings.questionableFixes ? $.blackBloodMode != 2 : (!$.blackBloodMode as any) == 2)) {
                            safe(thing).splatterPending = true;
                            safe(thing).kind = Kind.Unnamed17;
                            $.attachPicture(thing, 17);
                            safe(thing).hp = $.healthByKind?.[thing?.kind];
                            safe(thing).aimX = safe(thing).aimY = 0;
                        } else if (thing?.kind == Kind.Gaper && random(2) == 0 && thing?.hp > -25) {
                            safe(thing).splatterPending = true;
                            $.attachPicture(thing, 11);
                            safe(thing).kind = Kind.Gusher;
                            safe(thing).passesThroughEnemies = true;
                            safe(thing).hp = $.healthByKind?.[thing?.kind];
                            $.drawStain(thing?.positionX, thing?.positionY, random(10) + 1, Math.random() + 0.6);
                        } else if (thing?.kind == Kind.Globin && thing?.sprite?._currentframe < 3) {
                            safe(thing).splatterPending = true;
                            thing?.sprite?.gotoAndStop?.(5);
                            safe(thing).passesThroughEnemies = true;
                            safe(thing).hp = 10;
                            $.drawStain(thing?.positionX, thing?.positionY, random(10) + 1, Math.random() + 0.6);
                        } else if (thing?.kind == Kind.Satan) {
                            safe(thing).satanPhase++;
                            if (thing?.satanPhase == 4) {
                                safe(thing).hp = thing?.maxHp;
                                thing?.sprite?.gotoAndStop?.(8);
                                safe(thing).isTangible = false;
                            }
                        } else {
                            safe(thing).isEnding = true;
                        }
                    } else {
                        $.setTint(thing, 0.5, 0.5, 0.5, 200, 0, 0);
                        safe(thing).tintEndFrame = Math.round($.roomFrame + Math.min(6, damage / 1.5));
                        if (thing?.hasHealthBar) {
                            _root.hud?.bossBar?.bossBar?.gotoAndPlay?.(1);
                        }
                        if (thing?.kind == Kind.Scolex) {
                            safe(thing).tintEndFrame = Math.round($.roomFrame + Math.min(6, damage / 1.5));
                            for ($.j of keys($.scolexSegments)) {
                                if ($.scolexSegments?.[$.j]?.isTangible) {
                                    $.setTint($.scolexSegments?.[$.j], 0.5, 0.5, 0.5, 200, 0, 0);
                                    safe($.scolexSegments?.[$.j]).tintEndFrame = thing?.tintEndFrame;
                                }
                            }
                        } else if (thing?.kind == Kind.Mom) {
                            safe(thing).tintEndFrame = Math.round($.roomFrame + 1);
                            for ($.j of keys($.momParts)) {
                                if ($.momParts?.[$.j]?.isTangible || $.momParts?.[$.j]?.momPart == 3) {
                                    $.setTint($.momParts?.[$.j], 0.5, 0.5, 0.5, 200, 0, 0);
                                    safe($.momParts?.[$.j]).tintEndFrame = thing?.tintEndFrame;
                                }
                            }
                            safe(thing).tintEndFrame = Math.round($.roomFrame + Math.min(6, damage / 1.5));
                        } else if (thing?.kind == Kind.Chub) {
                            $.setTint($.chubSegments?.[1], 0.5, 0.5, 0.5, 200, 0, 0);
                            safe($.chubSegments?.[1]).tintEndFrame = thing?.tintEndFrame;
                            $.setTint($.chubSegments?.[2], 0.5, 0.5, 0.5, 200, 0, 0);
                            safe($.chubSegments?.[2]).tintEndFrame = thing?.tintEndFrame;
                            $.setTint($.chubSegments?.[3], 0.5, 0.5, 0.5, 200, 0, 0);
                            safe($.chubSegments?.[3]).tintEndFrame = thing?.tintEndFrame;
                        }
                    }
                }
            }
        };
        /** Sets the colour transform of a clip and remembers it in tint. */
        $.setTint = function setTint(thing: Root | Thing | Picture | Page, redFactor: number, greenFactor: number, blueFactor: number, redAdd: number, greenAdd: number, blueAdd: number): void {
            let tint = new flash.geom.ColorTransform();
            safe(tint).redMultiplier = redFactor;
            safe(tint).greenMultiplier = greenFactor;
            safe(tint).blueMultiplier = blueFactor;
            safe(tint).redOffset = redAdd;
            safe(tint).greenOffset = greenAdd;
            safe(tint).blueOffset = blueAdd;
            let loc3 = new flash.geom.Transform(thing);
            if ((thing as Thing)?.kind == Kind.EnemyShot || (thing as Thing)?.kind == Kind.Gib) {
                safe(thing).tint = tint;
            }
            safe(loc3).colorTransform = tint;
        };
        /** Colours the player strongly for 30 frames and mixes the colour into his lasting tint. Used by pills and by Infestation. */
        $.dyePlayer = function dyePlayer(red: number, green: number, blue: number): void {
            $.setTint($.player, 0.3, 0.3, 0.3, red * 1.3, green * 1.3, blue * 1.3);
            $.dyeEndFrame = $.roomFrame + 30;
            safe(_root.playerTint)[0] *= 0.4;
            safe(_root.playerTint)[1] *= 0.4;
            safe(_root.playerTint)[2] *= 0.4;
            safe(_root.playerTint)[0] += red / 160;
            safe(_root.playerTint)[1] += green / 160;
            safe(_root.playerTint)[2] += blue / 160;
        };
        /**
         * Sets tint and visibility of the player: rainbow colours while invincible, invisible in the blink frames, otherwise his lasting
         * tint, which gets redder with Bloody Lust.
         */
        $.updatePlayerTint = function updatePlayerTint(hidden: boolean): void {
            if ($.dyeEndFrame > $.roomFrame) {
                safe($.player)._alpha = 100;
            } else if ($.unicornTimer > 30 && !$.isGamekidActive) {
                if ($.unicornTimer % 4 == 0 && $.player?.sprite?._currentframe < 4) {
                    $.aux1 = 50;
                    $.aux2 = 70;
                    if ($.rollNextOption(6)) {
                        $.setTint($.player, 1, 0, 0, $.aux1, $.aux1, $.aux1);
                    } else if ($.rollNextOption()) {
                        $.setTint($.player, 0, 1, 0, $.aux1, $.aux1, $.aux1);
                    } else if ($.rollNextOption()) {
                        $.setTint($.player, 0, 0, 1, $.aux1, $.aux1, $.aux1);
                    } else if ($.rollNextOption()) {
                        $.setTint($.player, 1, 1, 0, $.aux2, $.aux2, $.aux2);
                    } else if ($.rollNextOption()) {
                        $.setTint($.player, 0, 1, 1, $.aux2, $.aux2, $.aux2);
                    } else if ($.rollNextOption()) {
                        $.setTint($.player, 1, 0, 1, $.aux2, $.aux2, $.aux2);
                    }
                }
            } else if (hidden) {
                safe($.player)._alpha = 0;
            } else if (!$.current?.isTimeAffected) {
                safe($.player)._alpha = 100;
                $.setTint($.player, _root.playerTint?.[0], _root.playerTint?.[1], _root.playerTint?.[2], 0, 0, 0);
            }
        };
        /** Starts the teleport animation of the player, the room changes at its end. Does nothing in the eternal challenge room. */
        $.startTeleport = function startTeleport(): void {
            $.player?.sprite?.gotoAndStop?.(7);
            $.teleportFrame = $.roomFrame + $.player?.sprite?.sprite?._totalframes - 3;
            _root.playSound("hell_portal2.wav");
        };
        /**
         * Hurts the player if he is not protected at the moment, first the soul hearts and then the red ones, and triggers all effects
         * of items and trinkets that react to it. killer is the kind of the attacker, 200 and more for what the player does to himself.
         * Returns true if it hurt.
         */
        $.hurtPlayer = function hurtPlayer(damage: number, killer: number): boolean | undefined {
            if (_root.floorNumber > 6) {
                damage = Math.max(damage, 1);
            }
            if ($.itemCounts?.[Item.TheWafer]) {
                damage = 0.5;
            }
            if (killer == 45) {
                if (!($.lastMomLaughFrame + 50 + random(130) > $.roomFrame)) {
                    $.lastMomLaughFrame = $.roomFrame;
                    _root.playSound("Mom_Vox_EvilLaugh.mp");
                }
            }
            if (_root.floorNumber == 9 && eq(_root.currentRoom, _root.bossRoom)) {
                $.playerWasHit = true;
            }
            // BUG OF THE ORIGINAL: Misprint: `mhheart` instead of `mheart`, Mom's Heart. Nothing sets it, so the condition is never true.
            // Effect: In the fight with her heart Mom never laughs at a wounded Isaac: `Mom_Vox_Filtered_EvilLaugh`, the muffled laugh, is
            // never heard.
            if (settings.fixBugs ? $.momsHeart : $.mhheart) {
                if (!($.lastMomLaughFrame + 50 + random(130) > $.roomFrame)) {
                    $.lastMomLaughFrame = $.roomFrame;
                    _root.playSound("Mom_Vox_Filtered_EvilLaugh.mp");
                }
            }
            if ($.invulnerableUntil - $.roomFrame < 0 && $.player?._visible && $.teleportFrame == undefined && $.shieldTimer < 0 && $.unicornTimer < 0 && $.player?.hp > 0 && !($.ponyChargeTimer > 0)) {
                if (damage > 0) {
                    $.lastDamageSource = killer;
                    $.playerTookDamage = true;
                    if (!(killer > 200)) {
                        _root.isUnhurt = false;
                    }
                    if (_root.soulHearts > 0) {
                        _root.soulHearts -= damage;
                        if (!(_root.soulHearts > 0)) {
                            _root.soulHearts = 0;
                        }
                    } else {
                        _root.soulHearts = 0;
                        safe($.player).hp -= damage;
                        if (_root.devilRoomState != 2 && _root.devilRoomState != 3 && !(killer > 200)) {
                            _root.devilRoomState = false;
                        }
                        if (!(killer > 200)) {
                            $.unhurtInRoom = false;
                        }
                    }
                    $.invulnerableUntil = $.roomFrame + damage * 60;
                    if (_root.itemCounts?.[Item.WhoreOfBabylon] && !$.itemCounts?.[Item.WhoreOfBabylon] && $.player?.hp > 0 && $.player?.hp < 1) {
                        safe($.itemCounts)[Item.WhoreOfBabylon] = 1.2;
                        $.becomeBabylon();
                        $.invulnerableUntil = $.roomFrame + 90;
                    } else if ($.itemCounts?.[Item.DeadBird]) {
                        safe($.itemCounts)[Item.DeadBird] = 0.55;
                    }
                    if ($.demonForm > 0) {
                        _root.playSound("Monster_Grunt_" + random(2) + "_B.mp");
                    } else {
                        _root.playSound("Isaac_Hurt_Grunt" + random(3) + ".mp");
                    }
                    // BUG OF THE ORIGINAL: The blood bank takes red hearts, so it puts the soul hearts aside for this call, and here nobody
                    // knows of them. Effect: From floor 7 on, where every hit takes a whole heart, the blood bank kills whoever has only
                    // one red heart left, whatever soul hearts he has.
                    if (settings.questionableFixes) {
                        // 201 is the blood bank, tmp11 the soul hearts that it gives back
                        if (killer == 201 && $.tmp11 > 0 && !($.player?.hp > 0)) {
                            safe($.player).hp = 0.5;
                        }
                    }
                    if (!($.player?.hp > 0) || !($.player?.maxHp > 0 || _root.soulHearts > 0)) {
                        $.player?.sprite?.gotoAndStop?.(6);
                        $.player?.sprite?.sprite?.gotoAndStop?.($.skin);
                        safe($.player).isEnding = true;
                    } else {
                        $.player?.sprite?.gotoAndStop?.(2);
                    }
                    return true;
                }
            }
        };
        /**
         * Draws a stain into the bitmap of stains on the floor, moved a little and turned upside down at random. Picture is the frame of
         * the stain clip (1 to 10 blood, others other colours), below 1 nothing is drawn.
         */
        $.drawStain = function drawStain(x: number, y: number, picture: number, stainScale: number): void {
            if (!(picture < 1)) {
                $.stainClip?.gotoAndStop?.(picture);
                $.aux1 = stainScale;
                if (random(2) == 0) {
                    $.aux2 = -$.aux1;
                } else {
                    $.aux2 = $.aux1;
                }
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.scale?.($.aux1, $.aux2);
                const arg1 = y + $.getRandomVectorPart(5) - 5;
                const arg2 = x + $.getRandomVectorPart(5);
                $.drawMatrix?.translate?.(arg2, arg1);
                $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                $.stainBitmap?.draw?.($.stainClip, $.drawMatrix, $.stainColor);
            }
        };
        /** Stamps a round shadow and the shadow clip into a bitmap of shadows. Never called, and that bitmap is never created. */
        $.drawShadow = function drawShadow(x: number, y: number): void {
            safe($.shadowPoint).x = x;
            safe($.shadowPoint).y = y;
            $.shadowCanvas?.copyPixels?.($.shadowStamp, $.shadowStamp?.rectangle, $.shadowPoint, undefined, undefined, true);
            $.drawMatrix = new flash.geom.Matrix();
            $.drawMatrix?.translate?.(x, y);
            $.shadowCanvas?.draw?.($.shadowClip, $.drawMatrix);
        };
        /**
         * Attaches a block that can be destroyed (poop, fire, egg, key block) on a tile at the point `$.vectorX`, `$.vectorY`. After the
         * tenth frame a free tile first becomes a poop tile; a tile whose value is not above 1.1 gets nothing. Damage from an earlier
         * visit is put back from the saved frames.
         */
        $.placeBlock = function placeBlock(blockName: string, tile: number, byMonster: boolean): undefined {
            if ($.roomFrame > 10 && $.tileValues?.[tile] < 0.9) {
                safe($.tileValues)[tile] = 1.5;
                // BUG OF THE ORIGINAL: Misprint: `clevzc` instead of `clevz`, the list in which monsters look for their way. Nothing reads
                // it. Effect: Monsters plan their way through the poop that Larry Jr. and others have dropped.
                if (settings.questionableFixes) {
                    safe($.solidTiles)[tile] = 1.5;
                } else {
                    safe($.clevzc)[tile] = 1.5;
                }
            }
            if ($.tileValues?.[tile] > 1.1) {
                let loc4 = _root.roomBlockFrames?.[_root.currentRoom]?.[$.nextBlockIndex];
                $.getTilePosition(tile);
                let loc2 = $.attachMovie(blockName, "de" + tile * 1, Math.round(tile + 501), {_y: $.vectorY, _x: $.vectorX});
                safe(loc2).positionX = loc2?._x;
                safe(loc2).positionY = loc2?._y;
                safe(loc2).isMadeByEnemy = byMonster;
                safe(loc2).blockIndex = $.nextBlockIndex;
                safe(loc2).name = blockName;
                if (loc4 > 0) {
                    loc2?.gotoAndStop?.(loc4);
                    if ($.tileValues?.[tile] == 4) {
                        safe($.tileValues)[tile] = 0;
                    } else {
                        safe($.tileValues)[tile] -= 0.13 * (loc4 - 1);
                    }
                }
                if ($.roomFrame < 10) {
                    loc2?.p?.gotoAndStop?.(loc2?.p?._totalframes);
                }
                if ($.roomFrame > 10) {
                    loc2?.gotoAndStop?.(6);
                }
                if (blockName == "locktile" && loc4 > 1) {
                    loc2?.gotoAndStop?.(3);
                }
                $.nextBlockIndex++;
            }
        };
        /**
         * Copies the counts of the items of Isaac for this room and changes the copy: items that switch each other off, a random item
         * for 191, Whore of Babylon only at half a heart or less, a random item for the Liberty Cap.
         */
        $.loadRoomItems = function loadRoomItems(): void {
            $.itemCounts = _root.itemCounts?.slice?.(0, -1);
            if (_root.isFloorRevealed) {
                safe($.itemCounts)[Item.TheCompass] = safe($.itemCounts)[Item.TreasureMap] = true as unknown as number;
            }
            if ($.itemCounts?.[Item.ChocolateMilk] && $.itemCounts?.[Item.DrFetus]) {
                safe($.itemCounts)[Item.ChocolateMilk] = 0;
            }
            if (_root.itemCounts?.[Item.WhoreOfBabylon]) {
                if ($.player?.hp < 1) {
                    safe($.itemCounts)[Item.WhoreOfBabylon] = 1;
                    $.skin = 7;
                    $.isBabylonActive = true;
                } else {
                    safe($.itemCounts)[Item.WhoreOfBabylon] = 0;
                }
            }
        };
        /** Whore of Babylon starts: black skin, sound, overlay, and Isaac holds up item 122. */
        $.becomeBabylon = function becomeBabylon(): void {
            $.skin = 7;
            _root.jingle = _root.playSound("isaacsatanitemget.mp", 100);
            _root.itemOverlay?.gotoAndStop?.(13);
            $.player?.sprite?.gotoAndStop?.(11);
            safe($.player).item = Item.WhoreOfBabylon;
        };
        /**
         * Builds the room once in its first frame: items the character or the challenge starts with, pictures of the tiles, blocks,
         * monsters and things of the layout, doors, map and the pickups left behind on an earlier visit.
         */
        $.setUpRoom = function setUpRoom(): void {
            $.loadRoomItems();
            if (_root.itemCounts?.[Item.WhoreOfBabylon]) {
                if ($.player?.hp < 1) {
                    safe($.itemCounts)[Item.WhoreOfBabylon] = 1;
                    $.isBabylonActive = true;
                } else {
                    safe($.itemCounts)[Item.WhoreOfBabylon] = 0;
                }
            }
            if (_root.character > 0 && _root.isStartItemPending) {
                _root.isStartItemPending = false;
                $.tmp10 = [0, 45, 46, 34, 36, 117];
                $.higherThing = $.player;
                safe($.player).item = $.tmp10?.[_root.character];
                $.collectItem();
                if (_root.character == Character.Eve) {
                    safe(_root.itemCounts)[Item.WhoreOfBabylon] = 1;
                    _root.passiveItems?.push?.(122);
                }
            }
            if (!_root.gotChallengeItems && _root.unlocks?.[Unlock.TheD6] && _root.character == Character.Isaac) {
                safe($.player).isEmpty = false;
                $.lastItemFrame = -100;
                _root.gotChallengeItems = true;
                $.higherThing = $.player;
                safe($.player).item = Item.TheDice;
                $.collectItem();
            }
            if (_root.revivedBy) {
                $.player?.sprite?.gotoAndStop?.(4);
                if (_root.revivedBy == 3) {
                    safe($.player).item = Item.ForgetMeNow;
                } else if (_root.revivedBy == 2) {
                    safe($.player).item = Item.DeadCat;
                } else {
                    safe($.player).item = Item.OneUp;
                    _root.playSound("1up.wav");
                }
                _root.revivedBy = false;
            }
            for ($.index of keys(_root.roomCraters?.[_root.currentRoom])) {
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.translate?.(_root.roomCraters?.[_root.currentRoom]?.[$.index]?.[0], _root.roomCraters?.[_root.currentRoom]?.[$.index]?.[1]);
                $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                $.stainBitmap?.draw?.($.craterClip, $.drawMatrix);
            }
            $.nextBlockIndex = 0;
            if (_root.roomBlockFrames?.[_root.currentRoom] == undefined) {
                safe(_root.roomBlockFrames)[_root.currentRoom] = [];
            }
            if (_root.roomCraters?.[_root.currentRoom] == undefined) {
                safe(_root.roomCraters)[_root.currentRoom] = [];
            }
            if (_root.roomBlownTiles?.[_root.currentRoom] == undefined) {
                safe(_root.roomBlownTiles)[_root.currentRoom] = [];
            } else {
                for ($.index of keys(_root.roomBlownTiles?.[_root.currentRoom])) {
                    $.tmp1 = _root.roomBlownTiles?.[_root.currentRoom]?.[$.index];
                    safe($.tileValues)[$.tmp1] = 0;
                }
            }
            safe($.player).positionX = _root.playerStartX;
            safe($.player).positionY = _root.playerEntryY;
            if (!$.nomore && _root.donelev?.[_root.currentRoom] && _root.chesttype?.[_root.currentRoom] != 4) {
                _root.m?.nextFrame?.();
            }
            $.savedQuality = _root._quality;
            if ($.savedQuality != "high") {
                _root._quality = "high";
            }
            if (!$.isErrorRoom) {
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.translate?.($.background?._x, $.background?._y - $.floorHolder?._y);
                $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                $.backgroundBitmap?.draw?.($.background, $.drawMatrix);
                $.tmp1 = 18;
                $.background?.topWall?.gotoAndStop?.($.tmp1);
                $.background?.leftWall?.gotoAndStop?.($.tmp1);
                $.background?.rightWall?.gotoAndStop?.($.tmp1);
                $.background?.bottomWall?.gotoAndStop?.($.tmp1);
                $.background?.floorPicture?.gotoAndStop?.($.tmp1);
                safe($.background)._visible = false;
            }
            $.aux1 = $.index + $.k;
            $.current = $.createEmptyMovieClip("dblockx", 489);
            $.rockBitmap = new flash.display.BitmapData($.roomBitmapWidth, $.roomBitmapHeight, true, 0);
            $.drawMatrix = new flash.geom.Matrix();
            $.drawMatrix?.translate?.(0, 0);
            $.current?.attachBitmap?.($.rockBitmap, 1);
            safe($.current)._yscale = safe($.current)._xscale = 100 / $.bitmapScale;
            for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                if ($.tileValues?.[$.index] > 0 && !($.tileValues?.[$.index] > 1) || $.tileValues?.[$.index] == 1.9 || $.tileValues?.[$.index] == 1.93 || $.tileValues?.[$.index] == 3) {
                    $.getTilePosition($.index);
                    if ($.tileValues?.[$.index] == 1.93) {
                        safe($.tileValues)[$.index] = 0.99;
                        if (!(_root.floorNumber < 7) && _root.floorNumber != 9) {
                            $.tileClip?.gotoAndStop?.(70);
                        } else {
                            $.tileClip?.gotoAndStop?.(21);
                        }
                    } else if ($.tileValues?.[$.index] == 3) {
                        $.aux1 = [$.tileValues?.[$.index + 1] == 3, $.tileValues?.[$.index + $.gridColumns] == 3, $.tileValues?.[$.index - 1] == 3, $.tileValues?.[$.index - $.gridColumns] == 3];
                        $.aux2 = random(2) - 1;
                        if ($.aux1?.[0]) {
                            $.aux2 = 1;
                        }
                        if ($.aux1?.[1]) {
                            $.aux2 = 2;
                        }
                        if ($.aux1?.[2]) {
                            $.aux2 = 3;
                        }
                        if ($.aux1?.[3]) {
                            $.aux2 = 4;
                        }
                        if ($.aux1?.[2] && $.aux1?.[0]) {
                            $.aux2 = 5;
                        }
                        if ($.aux1?.[3] && $.aux1?.[1]) {
                            $.aux2 = 6;
                        }
                        if ($.aux1?.[0] && $.aux1?.[1]) {
                            $.aux2 = 7;
                        }
                        if ($.aux1?.[1] && $.aux1?.[2]) {
                            $.aux2 = 8;
                        }
                        if ($.aux1?.[2] && $.aux1?.[3]) {
                            $.aux2 = 9;
                        }
                        if ($.aux1?.[3] && $.aux1?.[0]) {
                            $.aux2 = 10;
                        }
                        if ($.aux1?.[0] && $.aux1?.[1] && $.aux1?.[2]) {
                            $.aux2 = 11;
                        }
                        if ($.aux1?.[1] && $.aux1?.[2] && $.aux1?.[3]) {
                            $.aux2 = 12;
                        }
                        if ($.aux1?.[2] && $.aux1?.[3] && $.aux1?.[0]) {
                            $.aux2 = 13;
                        }
                        if ($.aux1?.[3] && $.aux1?.[0] && $.aux1?.[1]) {
                            $.aux2 = 14;
                        }
                        if ($.aux1?.[0] && $.aux1?.[1] && $.aux1?.[2] && $.aux1?.[3]) {
                            $.aux2 = 15;
                        }
                        $.tileClip?.gotoAndStop?.(23 + $.aux2);
                    } else if ($.tileValues?.[$.index] == 1.9) {
                        safe($.tileValues)[$.index] = 1.8;
                        $.tileClip?.gotoAndStop?.(random(4) + 11);
                    } else if ($.tileValues?.[$.index] == 1) {
                        if (!(_root.floorNumber < 7) && _root.floorNumber != 9) {
                            $.tileClip?.gotoAndStop?.(80 + random(3));
                        } else if (eq(_root.tintedRocks?.[_root.currentRoom], $.index)) {
                            $.tileClip?.gotoAndStop?.(15);
                        } else {
                            $.tileClip?.gotoAndStop?.(random(10) + 1);
                        }
                    } else {
                        $.tileClip?.gotoAndStop?.(94 + random(5) + _root.floorNumber * 5);
                        safe($.solidTiles)[$.index] = safe($.tileValues)[$.index] = 0;
                    }
                    $.drawMatrix = new flash.geom.Matrix();
                    $.drawMatrix?.translate?.($.vectorX, $.vectorY);
                    $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                    $.rockBitmap?.draw?.($.tileClip, $.drawMatrix);
                }
            }
            $.yyo = 1;
            for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                switch ($.tileValues?.[$.index]) {
                    case 4:
                        $.placeBlock("locktile", $.index);
                        break;
                    case 1.3:
                        $.placeBlock("egg", $.index);
                        break;
                    case 1.4:
                        $.placeBlock("fireblock", $.index);
                        break;
                    case 1.5:
                        $.placeBlock("breakblock", $.index);
                }
            }
            if ($.savedQuality != "high") {
                _root._quality = $.savedQuality;
            }
            for ($.index = 0; $.index < 700; $.index += 10) {
                safe($.tileValues)[$.getTileAt(40 + $.index, 130)] = 1.9;
            }
            for ($.index = 0; $.index < 700; $.index += 10) {
                safe($.tileValues)[$.getTileAt(40 + $.index, 450)] = 1.9;
            }
            for ($.index = 0; $.index < 300; $.index += 10) {
                safe($.tileValues)[$.getTileAt(40, 130 + $.index)] = 1.9;
            }
            for ($.index = 0; $.index < 300; $.index += 10) {
                safe($.tileValues)[$.getTileAt(600, 130 + $.index)] = 1.9;
            }
            for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                if ($.tileValues?.[$.index] < 0) {
                    $.tmp1 = 9 - $.tileValues?.[$.index];
                    if (!$.wasVisited || $.tmp1 == 42) {
                        $.getTilePosition($.index);
                        if ($.tmp1 < 10) {
                            $.tmp1 = 5 - $.tileValues?.[$.index];
                        }
                        $.tmp2 = 1;
                        if ($.tmp1 == 62) {
                            $.tmp2 = 7;
                        }
                        if (!_root.roomsSetUp?.[_root.currentRoom] || $.tmp1 > 6) {
                            for ($.i = 0; $.i < $.tmp2; $.i++) {
                                $.createThing($.vectorX, $.vectorY + 10 + $.i, 0, 0, 0, 0, $.tmp1);
                            }
                        }
                        safe($.tileValues)[$.index] = 0;
                    }
                }
                if (!(Math.abs($.tileValues?.[$.index]) > 0)) {
                    safe($.tileValues)[$.index] = 0;
                }
            }
            if ($.wasVisited) {
                for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                    if ($.tileValues?.[$.index] < 0) {
                        safe($.tileValues)[$.index] = 0;
                    }
                    if (!(Math.abs($.tileValues?.[$.index]) > 0)) {
                        safe($.tileValues)[$.index] = 0;
                    }
                }
            }
            $.solidTiles = $.tileValues?.slice?.(0, -1);
            for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                if ($.solidTiles?.[$.index] == 2 || $.solidTiles?.[$.index] == 0.99 || $.solidTiles?.[$.index] == 3.6) {
                    safe($.solidTiles)[$.index] = 0;
                }
                if ($.solidTiles?.[$.index] > 1 && $.solidTiles?.[$.index] < 2 || $.solidTiles?.[$.index] == 3) {
                    safe($.solidTiles)[$.index] = 1;
                }
            }
            for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                $.tmp2 = $.solidTiles?.[$.index] + " " + $.solidTiles?.[$.index + $.gridColumns + 1];
                $.tmp3 = $.solidTiles?.[$.index + 1] + " " + $.solidTiles?.[$.index + $.gridColumns];
                if ($.tmp2 == "0 0" && $.tmp3 == "1 1") {
                    safe($.solidTiles)[$.index] = 2;
                    safe($.solidTiles)[$.index + $.gridColumns + 1] = 2;
                }
                if ($.tmp2 == "1 1" && $.tmp3 == "0 0") {
                    safe($.solidTiles)[$.index + 1] = 2;
                    safe($.solidTiles)[$.index + $.gridColumns] = 2;
                }
            }
            for ($.index of keys($.solidTiles)) {
                if ($.solidTiles?.[$.index] == 2) {
                    safe($.solidTiles)[$.index] = 1;
                }
            }
            for ($.index = 0; $.index < $.tileValues?.length; $.index++) {
                $.tmp2 = $.solidTiles?.[$.index] + " " + $.solidTiles?.[$.index + 1];
                $.tmp4 = $.tileValues?.[$.index] + " " + $.tileValues?.[$.index + 1];
                $.tmp3 = $.solidTiles?.[$.index] + " " + $.solidTiles?.[$.index + $.gridColumns];
                $.tmp5 = $.tileValues?.[$.index] + " " + $.tileValues?.[$.index + $.gridColumns];
                if ($.tmp2 == "1 1" && $.tmp4 == "0 0") {
                    safe($.solidTiles)[$.index] = 0;
                    safe($.solidTiles)[$.index + 1] = 0;
                }
                if ($.tmp3 == "1 1" && $.tmp5 == "0 0") {
                    safe($.solidTiles)[$.index + 1] = 0;
                    safe($.solidTiles)[$.index + $.gridColumns] = 0;
                }
            }
            for ($.index of keys($.doors)) {
                $.current = $.doors?.[$.index];
                $.current?.gotoAndStop?.(4);
                if ($.isErrorRoom) {
                    safe($.current)._visible = false;
                } else if (eq(_root.currentRoom, _root.bossRoom) && !$.current?._visible && (Math.abs($.index - _root.exitDoor) == 2 || eq($.index, _root.exitDoor) || !(_root.exitDoor > 0)) && !$.hasDevilDoor) {
                    $.hasDevilDoor = true;
                    safe($.current)._visible = true;
                    safe($.current).targetRoom = 166;
                } else if ($.isDevilRoom) {
                    safe($.current)._visible = false;
                    if ((Math.abs($.index - _root.exitDoor) == 2 || !(_root.exitDoor > 0)) && !$.hasDevilDoor) {
                        $.hasDevilDoor = true;
                        safe($.current).targetRoom = _root.previousRoom;
                        if ($.current?.targetRoom == 166 || !($.current?.targetRoom > 0)) {
                            safe($.current).targetRoom = 35;
                        }
                        safe($.current)._visible = true;
                    }
                }
                if ($.current?._visible) {
                    safe($.current).doorCell = $.getTileAt($.current?._x, $.current?._y);
                    safe(_root.seenRooms)[$.current?.targetRoom] = true;
                    if (eq(_root.currentRoom, _root.treasureRoom)) {
                        _root.isTreasureKnown = true;
                    }
                    if ($.itemCounts?.[Item.SpelunkerHat]) {
                        if (eq($.current?.targetRoom, _root.treasureRoom)) {
                            _root.isTreasureKnown = true;
                        }
                        if (eq($.current?.targetRoom, _root.secretRoom)) {
                            $.revealSecretRoom?.();
                        }
                        if (eq($.current?.targetRoom, _root.miniBossRoom)) {
                            _root.miniBossRoomSeen = true;
                        }
                    }
                    if (eq(_root.currentRoom, _root.secretRoom) && (_root.previousRoom == undefined || eq(_root.previousRoom, _root.currentRoom)) && !eq($.current?.targetRoom, _root.bossRoom)) {
                        _root.previousRoom = $.current?.targetRoom;
                    }
                    if (eq(_root.currentRoom, _root.secretRoom) && (eq(_root.previousRoom, $.current?.targetRoom) || $.itemCounts?.[Item.XrayVision]) || $.itemCounts?.[Item.XrayVision] && eq($.current?.targetRoom, _root.secretRoom) && !eq(_root.currentRoom, _root.bossRoom) && !eq(_root.currentRoom, _root.miniBossRoom)) {
                        safe($.current).isSecretDoor = true;
                        $.current?.gotoAndStop?.(17);
                        safe($.tileValues)[$.current?.doorCell] = 0;
                    } else if ((eq($.current?.targetRoom, _root.secretRoom) || eq(_root.currentRoom, _root.secretRoom)) && !$.isDevilRoom) {
                        safe($.current).isSecretDoor = true;
                        $.current?.gotoAndStop?.(10);
                        safe($.tileValues)[$.current?.doorCell] = 1.85;
                        if (eq($.current?.targetRoom, _root.bossRoom) || eq(_root.currentRoom, _root.bossRoom) || eq(_root.currentRoom, _root.miniBossRoom) || eq(_root.currentRoom, _root.challengeRoom)) {
                            safe($.tileValues)[$.current?.doorCell] = 2;
                        }
                    } else if ($.isDevilRoom || $.current?.targetRoom == 166) {
                        safe($.current).isDevilDoor = true;
                        $.current?.gotoAndStop?.(12);
                    } else if (eq($.current?.targetRoom, _root.bossRoom) || eq(_root.currentRoom, _root.bossRoom)) {
                        safe($.current).belongsToBoss = true;
                        _root.isBossRoomDiscovered = true;
                        $.current?.gotoAndStop?.(16);
                    } else if (eq($.current?.targetRoom, _root.challengeRoom) || eq(_root.currentRoom, _root.challengeRoom)) {
                        $.challengeStage = 1;
                        _root.isChallengeDiscovered = true;
                        safe($.current).isChallengeDoor = true;
                        $.current?.gotoAndStop?.(27);
                    } else if (eq($.current?.targetRoom, _root.arcadeRoom)) {
                        _root.arcadeRoomSeen = true;
                        safe($.current).isArcadeDoor = true;
                        $.current?.gotoAndStop?.(20);
                    } else if (eq($.current?.targetRoom, _root.treasureRoom) || eq(_root.currentRoom, _root.treasureRoom)) {
                        _root.isTreasureKnown = true;
                        safe($.current).isTreasureDoor = true;
                        if (_root.treasureUnlocked) {
                            $.current?.gotoAndStop?.(32);
                        } else {
                            $.current?.gotoAndStop?.(30);
                        }
                    } else if (eq($.current?.targetRoom, _root.shopRoom)) {
                        _root.isShopDiscovered = true;
                        safe($.current).shop = true;
                        $.current?.gotoAndStop?.(9);
                    } else {
                        safe($.tileValues)[$.current?.doorCell] = 1.85;
                    }
                }
                $.tmp2 = 28;
                $.tmp1 = ($.current?._rotation - 90) / 180 * 3.141592653589793;
                safe($.current).positionX = $.current?._x - Math.sin($.tmp1) * $.tmp2;
                safe($.current).positionY = $.current?._y + Math.cos($.tmp1) * $.tmp2;
            }
            $.drawMinimap();
            for ($.index of keys(_root.roomPickups?.[_root.currentRoom])) {
                $.createThing(_root.roomPickups?.[_root.currentRoom]?.[$.index]?.[1], _root.roomPickups?.[_root.currentRoom]?.[$.index]?.[2], 0, 0, 0, 0, 5 + _root.roomPickups?.[_root.currentRoom]?.[$.index]?.[0] * 0.01);
            }
            if ($.gopill) {
                $.createThing(320, 240, 0, 0, 0, 0, Kind.PocketPickup);
            }
            if ($.hasSpecialLayout) {
                $.roomLayout?.gotoAndStop?.("empty");
                $.roomLayout?.swapDepths?.(33901);
            } else {
                $.gotoAndStop("empty");
            }
            $.ladderClip?.swapDepths?.(491);
            safe(_root.roomsSetUp)[_root.currentRoom] = true;
        };
        /**
         * Called by the markers inside the layout clips: writes the value of the marker to the tile below it. A half transparent marker
         * (alpha below 75) lowers the value by 0.1, a fainter one (below 30) by 0.2, which stands for a variant; a half transparent rock
         * becomes a wall (1.9).
         */
        $.placeTile = function placeTile(marker: MovieClip, value: number): void {
            if (!($.tileValues?.length > 1)) {
                $.tileValues = new Array(200);
            }
            if (marker?._alpha < 75) {
                if (value == 1) {
                    value = 1.9;
                } else if (value < -0.5 || value > 0) {
                    value -= 0.1;
                }
            }
            let loc2 = $.getTileAt(marker?._x, marker?._y);
            safe($.tileValues)[loc2] = value;
        };
        /**
         * Mirrors a clip of `$.current` when its sign does not fit the direction. Without a clip it takes the last one used for this
         * thing or its picture. Small directions do nothing.
         */
        $.faceSideways = function faceSideways(direction: number, clip: MovieClip): void {
            safe($.current).flipClip = clip;
            if (clip == undefined) {
                if ($.current?.flipClip == undefined) {
                    clip = $.current?.sprite;
                } else {
                    clip = $.current?.flipClip;
                }
            }
            safe($.current).canFlip = true;
            if (direction * clip?._xscale < -100) {
                safe(clip)._xscale *= -1;
            }
        };
        /**
         * One frame of walking to a point. With a free line it goes straight, otherwise along a grid of steps from the target that is
         * kept for a while; only one thing may search such a grid in a frame. Marks its own tile as occupied and leaves the vector to
         * the next point in `$.vectorX`, `$.vectorY`. targetX is reused as an index.
         */
        $.walkTo = function walkTo(thing: Thing, targetX: number, targetY: number, speedFactor: number): void {
            if (thing?.speedFactor == undefined) {
                safe(thing).speedFactor = 1;
            }
            if (thing?.kind == Kind.MrMaw) {
                speedFactor *= 1.1;
            }
            if ((!eq(thing?.positionX, targetX) || !eq(thing?.positionY, targetY)) && $.roomFrame > 5) {
                $.aux1 = $.getTileAt(targetX, targetY);
                $.getTilePosition($.aux1);
                $.targetTileX = $.vectorX;
                $.targetTileY = $.vectorY;
                $.aux2 = $.getTileAt(thing?.positionX, thing?.positionY);
                $.getTilePosition($.aux2);
                $.ownTileX = $.vectorX;
                $.ownTileY = $.vectorY;
                if (!eq($.aux2, thing?.currentTile)) {
                    safe(thing).tiletimer--;
                    if (thing?.currentTile == undefined || thing?.tiletimer < 0 || eq(thing, $.player)) {
                        safe(thing).currentTile = $.aux2;
                        safe(thing).tiletimer = 2 / Math.max(0.2, speedFactor);
                    }
                }
                if ($.roomFrame % 3 == 1) {
                    $.aux2 = 40 / $.getVectorLength(thing?.velocityX, thing?.velocityY);
                    $.aux2 = $.tileValues?.[$.getTileAt(thing?.positionX + thing?.velocityX * $.aux2, thing?.positionY + thing?.velocityY * $.aux2)];
                    if ($.aux2 > 0 && $.aux2 < 1) {
                        safe(thing).speedFactor = 0.7;
                    } else {
                        safe(thing).speedFactor = 1;
                    }
                }
                $.aux2 = thing?.currentTile;
                if ($.tileValues?.[thing?.currentTile] < 0.99 && thing?.kind != Kind.Mulligan) {
                    if (thing?.kind == Kind.ParaBite) {
                        safe($.tileValues)[thing?.currentTile] = 0.2;
                    } else {
                        safe($.tileValues)[thing?.currentTile] = 0.9;
                    }
                }
                if (speedFactor == undefined) {
                    speedFactor = 1;
                }
                speedFactor *= thing?.speedFactor;
                $.hasNoWay = true;
                if (($.roomFrame + thing?.index) % 10 == 1) {
                    if (thing?.isPlayerClose) {
                        safe(thing).hasClearPath = $.isPathClear = $.isWallFreeLine($.ownTileX, $.ownTileY, $.targetTileX, $.targetTileY);
                    } else {
                        safe(thing).hasClearPath = $.isPathClear = $.isWideLineClear($.ownTileX, $.ownTileY, $.targetTileX, $.targetTileY);
                    }
                    if (thing?.hasClearPath && !(thing?.lastGroanFrame + 40 > $.roomFrame) && random(3) == 0 && $.playsWalkerVoice) {
                        safe(thing).lastGroanFrame = $.roomFrame;
                        _root.playSound("Zombie_Walker_Kid.mp", 100);
                    }
                } else {
                    $.isPathClear = thing?.hasClearPath;
                }
                thing?.sprite?.headPicture?.stop?.();
                if (!thing?.isHunting) {
                    speedFactor *= 0.83;
                }
                if (thing?.sprite?.headPicture?._currentframe > 2) {
                    speedFactor *= 1.2;
                    thing?.sprite?.headPicture?.nextFrame?.();
                } else if (thing?.isHunting) {
                    thing?.sprite?.headPicture?.gotoAndStop?.(2);
                }
                if ($.isPathClear && ($.distance = $.getDistanceWithin(thing?.positionX, thing?.positionY, targetX, targetY, 750, true)) || eq($.aux1, $.aux2)) {
                    if (thing?.isHunting) {
                        thing?.sprite?.headPicture?.nextFrame?.();
                        speedFactor *= 1.1;
                    }
                    safe(thing).tiletimer -= 5;
                    safe(thing).pathTimer -= 10;
                    $.vectorX = targetX;
                    $.vectorY = targetY;
                    $.hasNoWay = false;
                } else if ($.tileValues?.[$.aux1] != 1) {
                    if ((thing?.pathGrid == undefined || thing?.pathTimer < 0) && $.canSearchPath) {
                        $.canSearchPath = false;
                        safe(thing).pathGrid = $.tileValues?.slice?.(0, -1);
                        $.frontier = [];
                        $.nextFrontier = [];
                        for ($.j = -1; $.j > -100 && !(thing?.pathGrid?.[$.aux2] < 0); $.j--) {
                            if ($.j == -1) {
                                $.visitPathTile($.aux1, -1);
                            } else {
                                for ($.index of keys($.frontier)) {
                                    $.aux1 = thing?.pathGrid?.[$.frontier?.[$.index]];
                                    if ($.aux1 < $.j) {
                                        $.nextFrontier?.push?.($.frontier?.[$.index]);
                                    } else {
                                        $.getTilePosition($.frontier?.[$.index]);
                                        $.visitPathTile($.getTileAt($.vectorX, $.vectorY + $.tileSize), $.aux1);
                                        $.visitPathTile($.getTileAt($.vectorX + $.tileSize, $.vectorY), $.aux1);
                                        $.visitPathTile($.getTileAt($.vectorX - $.tileSize, $.vectorY), $.aux1);
                                        $.visitPathTile($.getTileAt($.vectorX, $.vectorY - $.tileSize), $.aux1);
                                    }
                                }
                            }
                            safe($.nextFrontier)[$.nextFrontier?.length] = 0;
                            $.frontier = $.nextFrontier?.slice?.(0, -1);
                            $.nextFrontier = [];
                        }
                        if ($.j < -99) {
                            safe(thing).pathGrid = 0;
                        }
                        safe(thing).pathTimer = Math.min(20, -$.j) + $.things?.length * 2 + 7;
                    }
                    safe(thing).pathTimer -= speedFactor * 3;
                    if (thing?.pathGrid != undefined && (thing?.pathGrid as number[] | number) != 0) {
                        $.getTilePosition($.aux2);
                        $.aux3 = -100;
                        $.neighborTiles = [$.getTileAt($.vectorX + $.tileSize, $.vectorY), $.getTileAt($.vectorX - $.tileSize, $.vectorY + $.tileSize), $.getTileAt($.vectorX - $.tileSize, $.vectorY), $.getTileAt($.vectorX - $.tileSize, $.vectorY - $.tileSize), $.getTileAt($.vectorX, $.vectorY - $.tileSize), $.getTileAt($.vectorX + $.tileSize, $.vectorY - $.tileSize), $.getTileAt($.vectorX, $.vectorY + $.tileSize), $.getTileAt($.vectorX + $.tileSize, $.vectorY + $.tileSize)];
                        $.blockedNeighbors = [0, 0, 0, 0, 0, 0, 0, 0];
                        $.unusedNeighborMarks = [0, 0, 0, 0, 0, 0, 0, 0];
                        for ($.index of keys($.neighborTiles)) {
                            if ($.tileValues?.[$.neighborTiles?.[$.index]] != 0) {
                                safe($.blockedNeighbors)[$.index] = 1;
                            }
                        }
                        for ($.index of keys($.neighborTiles)) {
                            if ($.blockedNeighbors?.[$.index] == 1) {
                                safe($.unusedNeighborMarks)[$.index] = -1;
                                safe($.unusedNeighborMarks)[$.index + 1] = -1;
                                safe($.unusedNeighborMarks)[$.index - 1] = -1;
                                if ($.index == 0 || $.index == 7) {
                                    safe($.unusedNeighborMarks)[7] = -1;
                                    safe($.unusedNeighborMarks)[0] = -1;
                                }
                            }
                        }
                        for ($.index of keys($.neighborTiles)) {
                            if ($.solidTiles?.[$.neighborTiles?.[$.index]] == 0) {
                                $.considerPathTile($.neighborTiles?.[$.index], 0);
                            }
                        }
                        if ($.aux3 < 0) {
                            $.getTilePosition($.bestPathTile);
                            $.hasNoWay = false;
                        }
                    }
                }
                if (!$.hasNoWay && ($.distance = $.getVectorLength($.vectorX, $.vectorY)) > 0.1) {
                    let distanceX = $.vectorX - thing?.positionX;
                    let distanceY = $.vectorY - thing?.positionY;
                    $.vectorX = distanceX;
                    $.vectorY = distanceY;
                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                    if ($.distance > 1) {
                        $.distance = Math.min($.distance * 0.1, 2) / $.distance * speedFactor;
                        safe(thing).velocityX *= 0.7;
                        safe(thing).velocityY *= 0.7;
                        safe(thing).velocityX += $.vectorX * $.distance;
                        safe(thing).velocityY += $.vectorY * $.distance;
                    }
                } else {
                    $.vectorX = $.vectorY = 0;
                    safe(thing).velocityX *= 0.5;
                    safe(thing).velocityY *= 0.5;
                }
            } else {
                $.vectorX = $.vectorY = 0;
                safe(thing).velocityX *= 0.85;
                safe(thing).velocityY *= 0.85;
            }
            $.playsWalkerVoice = false;
        };
        /**
         * True if the point is outside of the room or on a solid tile that is not a pit. Remembers the tile in `$.lastCheckedTile`. x is
         * reused for the value of the tile.
         */
        $.blocksShot = function blocksShot(x: number, y: number): boolean | undefined {
            if (x > 20 && x < 620 && y > 110 && y < 447) {
                x = $.tileValues?.[$.getTileAt(x, y)];
                if (!(x < 1) && x != 3) {
                    return true;
                }
            } else {
                return true;
            }
        };
        /**
         * True if the point is outside of the room or on a wall or closed door (above 1.8, not a pit). x is reused for the value of the
         * tile.
         */
        $.blocksFlyer = function blocksFlyer(x: number, y: number): boolean | undefined {
            if (x > 20 && x < 620 && y > 110 && y < 447) {
                x = $.tileValues?.[$.getTileAt(x, y)];
                if (x > 1.8 && x != 3) {
                    return true;
                }
            } else {
                return true;
            }
        };
        /** True if the point of the room lies on a puddle of creep. */
        $.touchesCreep = function touchesCreep(x: number, y: number): boolean {
            return $.creepLayer?.hitTest?.(x + $._x, y + $._y, true);
        };
        /** True if the point is outside of the room or on any solid tile, pits included. x is reused for the value of the tile. */
        $.blocksWalker = function blocksWalker(x: number, y: number): boolean | undefined {
            if (x > 20 && x < 620 && y > 110 && y < 447) {
                x = $.tileValues?.[$.getTileAt(x, y)];
                if (!(x < 1)) {
                    return true;
                }
            } else {
                return true;
            }
        };
        /**
         * Used along a line: a solid tile sets the rating `$.tmp5` to -1, a tile occupied by a monster takes 0.1 away. Spikes and webs
         * (0.99) count as free.
         */
        $.rateWalkTile = function rateWalkTile(tile: number): void {
            tile = $.tileValues?.[tile];
            if (tile != 0.99) {
                if (!(tile < 1)) {
                    $.tmp5 = -1;
                } else if (tile > 0) {
                    $.tmp5 -= 0.3;
                }
            }
        };
        /** The same as `rateWalkTile` for shots: pits do not count, while 0.99 takes 0.1 away. */
        $.rateShotTile = function rateShotTile(tile: number): void {
            tile = $.tileValues?.[tile];
            if (tile != 3) {
                if (!(tile < 1)) {
                    $.tmp5 = -1;
                } else if (tile > 0) {
                    $.tmp5 -= 0.3;
                }
            }
        };
        /**
         * True if no wall or closed block (1.8 and more, without 1.85 and pits) lies on the line. Rocks do not stop it. targetX is
         * reused for the tile.
         */
        $.isWallFreeLine = function isWallFreeLine(x: number, y: number, targetX: number, targetY: number): boolean {
            let stepX = x - targetX;
            let stepY = y - targetY;
            let distance = $.getVectorLength(stepX, stepY);
            let clearness = 2.5;
            if (distance > 0) {
                stepX /= distance;
                stepY /= distance;
                stepX *= 10;
                stepY *= 10;
                for (let travelled = 0; travelled < distance; travelled += 10) {
                    x -= stepX;
                    y -= stepY;
                    targetX = $.getTileAt(x, y);
                    if (!($.tileValues?.[targetX] < 1.8) && $.tileValues?.[targetX] != 1.85 && $.tileValues?.[targetX] != 3) {
                        clearness = -1;
                    }
                }
            }
            return clearness > 0;
        };
        /** True if a walker could go along the line; tests one point every 10 pixels, so it can slip past corners. */
        $.isThinLineClear = function isThinLineClear(x: number, y: number, targetX: number, targetY: number): boolean {
            let stepX = x - targetX;
            let stepY = y - targetY;
            let distance = $.getVectorLength(stepX, stepY);
            $.tmp5 = 2.5;
            $.tmp6 = 5;
            if (distance > 0) {
                stepX /= distance;
                stepY /= distance;
                stepX *= 10;
                stepY *= 10;
                for (let travelled = 0; travelled < distance; travelled += 10) {
                    x -= stepX;
                    y -= stepY;
                    $.rateWalkTile($.getTileAt(x, y));
                }
            }
            return $.tmp5 > 0;
        };
        /**
         * True if a walker 10 pixels wide could go along the line; tests four points every 6 pixels. Many occupied tiles on the way also
         * close it.
         */
        $.isWideLineClear = function isWideLineClear(x: number, y: number, targetX: number, targetY: number): boolean {
            let stepX = x - targetX;
            let stepY = y - targetY;
            let distance = $.getVectorLength(stepX, stepY);
            $.tmp5 = 2.5;
            $.tmp6 = 5;
            if (distance > 0) {
                stepX /= distance;
                stepY /= distance;
                stepX *= 10;
                stepY *= 10;
                for (let travelled = 0; travelled < distance; travelled += 10) {
                    x -= stepX;
                    y -= stepY;
                    $.rateWalkTile($.getTileAt(x + $.tmp6, y + $.tmp6));
                    $.rateWalkTile($.getTileAt(x - $.tmp6, y + $.tmp6));
                    $.rateWalkTile($.getTileAt(x - $.tmp6, y - $.tmp6));
                    $.rateWalkTile($.getTileAt(x + $.tmp6, y - $.tmp6));
                }
            }
            return $.tmp5 > 0;
        };
        /**
         * True if a shot could fly along the line: four points 2 pixels around it every 10 pixels, pits do not stop it. targetX is
         * reused for the first tile.
         */
        $.isShotLineClear = function isShotLineClear(x: number, y: number, targetX: number, targetY: number): boolean {
            let stepX = x - targetX;
            let stepY = y - targetY;
            let distance = $.getVectorLength(stepX, stepY);
            $.tmp5 = 2.5;
            $.tmp6 = 2;
            if (distance > 0) {
                stepX /= distance;
                stepY /= distance;
                stepX *= 10;
                stepY *= 10;
                for (let travelled = 0; travelled < distance; travelled += 10) {
                    x -= stepX;
                    y -= stepY;
                    $.rateShotTile($.getTileAt(x + $.tmp6, y + $.tmp6));
                    $.rateShotTile($.getTileAt(x - $.tmp6, y + $.tmp6));
                    $.rateShotTile($.getTileAt(x - $.tmp6, y - $.tmp6));
                    $.rateShotTile($.getTileAt(x + $.tmp6, y - $.tmp6));
                }
            }
            return $.tmp5 > 0;
        };
        /** Shows a big line of text on the screen: name of an item, pill, boss fight or fortune. */
        $.showTitle = function showTitle(text: any): void {
            safe(_root.hud?.st1).caption = text;
            _root.hud?.st1?.gotoAndPlay?.(1);
            safe(_root.hud?.st1)._visible = true;
        };
        /**
         * What has to be added to the number of an active item (`_root.activeItem`) to get the id of the item: 40 for 16 and from 18 on,
         * otherwise 32.
         */
        $.getActiveItemOffset = function getActiveItemOffset(activeItem: ActiveItem): number {
            if (!(activeItem < 18) || activeItem == ActiveItem.LemonMishap) {
                return 40;
            } else {
                return 32;
            }
        };
        /** What has to be taken from the id of an item to get its number as an active item: 32 below 55, otherwise 40. */
        $.getItemIdOffset = function getItemIdOffset(itemId: Item): number {
            if (itemId < 55) {
                return 32;
            } else {
                return 40;
            }
        };
        /**
         * Gives Isaac the item of `$.higherThing`: title, sound, counts, health, looks, pickups it brings, unlocks. An active item
         * changes places with the one he has. Does nothing for an empty pedestal or within 30 frames after the last item. weaponBefore
         * is never read.
         */
        $.collectItem = function collectItem(): void {
            let itemPicture;
            let weaponBefore = _root.weaponLook;
            if (!$.higherThing?.isEmpty) {
                if ($.roomFrame - $.lastItemSoundFrame > 30) {
                    $.lastItemSoundFrame = $.roomFrame;
                    if (_root.currentRoom == RoomCell.Start && _root.floorNumber == 1 && $.roomFrame < 15) {
                    } else if ($.higherThing?.item == Item.MagicMushroom || $.higherThing?.item == Item.OneUp || $.higherThing?.item == Item.MiniMush) {
                        _root.playSound("1up.wav");
                    } else if ($.higherThing?.item == Item.SuperBandage) {
                        _root.playSound("band aid pick up.wav", 50);
                    } else if (eq(_root.currentRoom, _root.bossRoom) || eq(_root.currentRoom, _root.miniBossRoom)) {
                        _root.playSound("Powerup2.mp", 50);
                    } else if (eq(_root.currentRoom, _root.treasureRoom)) {
                        _root.playSound("Powerup1.mp", 50);
                    } else if (eq(_root.currentRoom, _root.shopRoom)) {
                        _root.playSound("Powerup3.mp", 50);
                    } else {
                        _root.playSound("Choir_unlock.wav", 50);
                    }
                }
            }
            $.isItemPush = true;
            if (!$.higherThing?.isEmpty && !($.roomFrame - $.lastItemFrame < 30)) {
                if ($.challengeStage == 1 && eq(_root.currentRoom, _root.challengeRoom)) {
                    $.challengeStage = 2;
                }
                $.showTitle(_root.itemNames?.[$.higherThing?.item]);
                $.showSubtitle(_root.itemSubtitles?.[$.higherThing?.item]);
                if ($.higherThing?.sprite?._currentframe == 10) {
                    itemPicture = $.higherThing?.sprite?.sprite;
                } else {
                    itemPicture = $.higherThing?.sprite;
                }
                safe($.higherThing).isEmpty = true;
                if ($.higherThing?.item == Item.Lunch || $.higherThing?.item == Item.Dinner || $.higherThing?.item == Item.Dessert || $.higherThing?.item == Item.Breakfast || $.higherThing?.item == Item.RottenMeat) {
                    safe($.player).hp++;
                } else if ($.higherThing?.item == Item.MagicMushroom || $.higherThing?.item == Item.LessThanThree || $.higherThing?.item == Item.RawLiver) {
                    safe($.player).hp = 1000;
                    if ($.higherThing?.item == Item.LessThanThree) {
                        $.wearCostume?.(25);
                    }
                }
                safe(_root.itemCounts)[$.higherThing?.item]++;
                safe(_root.collectedItems)[$.higherThing?.item] = true;
                safe($.itemCounts)[$.higherThing?.item] = _root.itemCounts?.[$.higherThing?.item];
                if (!eq($.higherThing, $.player)) {
                    $.higherThing?.sprite?.sprite?.sprite?.gotoAndPlay?.(21);
                }
                $.player?.sprite?.gotoAndStop?.(4);
                safe($.player).item = $.higherThing?.item;
                if ($.higherThing?.item == Item.BloodOfTheMartyr) {
                    _root.weaponLook = 8;
                    $.wearCostume?.(7);
                } else if ($.higherThing?.item < 8) {
                    _root.headLook = _root.weaponLook = 1 + $.higherThing?.item;
                }
                if ($.higherThing?.item == Item.WoodenSpoon) {
                    $.wearCostume?.(27);
                }
                if ($.higherThing?.item == Item.DeadCat) {
                    if (_root.character == Character.BlueBaby) {
                        _root.soulHearts = 1;
                    } else {
                        safe(_root.itemCounts)[Item.Dinner] += 1 - $.player?.maxHp;
                    }
                    safe($.itemCounts)[Item.Dinner] = _root.itemCounts?.[Item.Dinner];
                }
                if ($.higherThing?.item == Item.DrFetus) {
                    _root.treasurePool?.push?.(Item.BobbyBomb, Item.BobbyBomb, Item.BobbyBomb, Item.BobbyBomb, Item.BobbyBomb, Item.BobbyBomb, Item.MrMega, Item.MrMega, Item.MrMega, Item.MrMega, Item.MrMega, Item.MrMega);
                }
                if ($.higherThing?.item == Item.BobbyBomb) {
                    _root.bombs += 5;
                } else if ($.higherThing?.item == Item.Brimstone) {
                    $.skin = _root.playerSkin = 7;
                } else if ($.higherThing?.item == Item.MomsKnife) {
                    _root.bodyLook = 15;
                } else if ($.higherThing?.item == Item.WhoreOfBabylon) {
                    safe($.itemCounts)[Item.WhoreOfBabylon] = false as unknown as number;
                } else if ($.higherThing?.item == Item.NineVolt) {
                    _root.itemCharge = 1;
                    $.wearCostume?.(36);
                } else if ($.higherThing?.item == Item.ALumpOfCoal) {
                    $.wearCostume?.(39);
                } else if ($.higherThing?.item == Item.BloodBag) {
                    safe($.player).hp += 5;
                    $.wearCostume?.(35);
                } else if ($.higherThing?.item == Item.BucketOfLard) {
                    safe($.player).hp += 0.5;
                    _root.bodyLook = 14;
                } else if ($.higherThing?.item == Item.OuijaBoard) {
                    _root.headLook = 32;
                    _root.weaponLook = 18;
                } else if ($.higherThing?.item == Item.MomsContacts) {
                    $.wearCostume?.(33);
                } else if ($.higherThing?.item == Item.MoneyEqualsPower) {
                    $.wearCostume?.(34);
                } else if ($.higherThing?.item == Item.TheCommonCold) {
                    _root.headLook = 26;
                    _root.weaponLook = 15;
                } else if ($.higherThing?.item == Item.TheParasite) {
                    _root.weaponLook = 16;
                    $.wearCostume?.(32);
                } else if ($.higherThing?.item == Item.MrMega) {
                    _root.headLook = 9;
                    _root.bombs += 5;
                } else if ($.higherThing?.item == Item.TheHalo) {
                    safe($.player).hp++;
                    $.wearCostume?.(29);
                } else if ($.higherThing?.item == Item.WiggleWorm) {
                    _root.headLook = 24;
                } else if ($.higherThing?.item == Item.MomsUnderwear) {
                    _root.bodyLook = 10;
                } else if ($.higherThing?.item == Item.LuckyFoot) {
                    _root.bodyLook = 11;
                } else if ($.higherThing?.item == Item.SteamSale) {
                    $.wearCostume?.(26);
                } else if ($.higherThing?.item == Item.TheBattery) {
                    $.wearCostume?.(24);
                } else if ($.higherThing?.item == Item.SuperBandage) {
                    _root.soulHearts += 2;
                    safe($.player).hp++;
                    $.wearCostume?.(23);
                } else if ($.higherThing?.item == Item.MonstrosTooth) {
                } else if ($.higherThing?.item == Item.LokisHorns) {
                    $.wearCostume?.(22);
                } else if ($.higherThing?.item == Item.LilChubby) {
                } else if ($.higherThing?.item == Item.SpiderBite) {
                    $.wearCostume?.(20);
                    _root.weaponLook = 14;
                } else if ($.higherThing?.item == Item.TheSmallRock) {
                    $.wearCostume?.(21);
                } else if ($.higherThing?.item == Item.SpelunkerHat) {
                    $.wearCostume?.(19);
                } else if ($.higherThing?.item == Item.DeadCat) {
                    safe($.itemCounts)[Item.DeadCat] = safe(_root.itemCounts)[Item.DeadCat] = 8;
                } else if ($.higherThing?.item == Item.LordOfThePit) {
                    _root.headLook = 22;
                    $.skin = _root.playerSkin = 7;
                } else if ($.higherThing?.item == Item.Rosary) {
                    _root.soulHearts += 3;
                    _root.shopPool?.push?.(Item.TheBible, Item.TheBible, Item.TheBible, Item.TheBible, Item.TheBible, Item.TheBible, Item.TheBible);
                    _root.bodyLook = 6;
                } else if ($.higherThing?.item == Item.TheMark) {
                    _root.soulHearts += 1;
                    $.wearCostume?.(17);
                } else if ($.higherThing?.item == Item.ThePact) {
                    _root.soulHearts += 2;
                    _root.bodyLook = 8;
                    _root.headLook = 20;
                    $.skin = _root.playerSkin = 7;
                } else if ($.higherThing?.item == Item.Transcendence) {
                    _root.bodyLook = 3;
                } else if ($.higherThing?.item == Item.TheVirus) {
                    _root.bodyLook = 4;
                    _root.headLook = 12;
                } else if ($.higherThing?.item == Item.RoidRage) {
                    _root.headLook = 11;
                // BUG OF THE ORIGINAL: The item 59 has two branches in this chain, only the first one is ever reached. Effect: The item
                // never sets `weaponLook` to 11. Not repaired: the first branch gives the item a look of its own, and picture 11 is the
                // same as the one without any item.
                // @ts-expect-error
                } else if ($.higherThing?.item == Item.WiggleWorm) {
                    _root.weaponLook = 11;
                } else if ($.higherThing?.item == Item.MomsLipstick) {
                    _root.headLook = 13;
                } else if ($.higherThing?.item == Item.MomsHeels) {
                    _root.bodyLook = 5;
                } else if ($.higherThing?.item == Item.TheCompass || $.higherThing?.item == Item.TreasureMap) {
                    $.drawMinimap();
                } else if ($.higherThing?.item == Item.Skatole) {
                    $.wearCostume?.(9);
                } else if ($.higherThing?.item == Item.ChocolateMilk) {
                    _root.headLook = 17;
                } else if ($.higherThing?.item == Item.MomsEye) {
                    _root.headLook = 18;
                } else if ($.higherThing?.item == Item.XrayVision) {
                    $.wearCostume?.(13);
                } else if ($.higherThing?.item == Item.PHD) {
                    safe($.player).hp += 2;
                    $.wearCostume?.(15);
                } else if ($.higherThing?.item == Item.WireCoatHanger) {
                    $.wearCostume?.(16);
                } else if ($.higherThing?.item == Item.TheBelt) {
                    _root.bodyLook = 7;
                }
                if ($.higherThing?.item == Item.CupidsArrow) {
                    _root.weaponLook = 10;
                }
                if (!($.higherThing?.item < 33) && $.higherThing?.item != Item.LuckyFoot && $.higherThing?.item != Item.CupidsArrow && $.higherThing?.item < 50 || $.higherThing?.item == Item.LemonMishap || $.higherThing?.item == Item.BookOfShadows || $.higherThing?.item == Item.AnarchistCookbook || $.higherThing?.item == Item.TheHourglass || $.higherThing?.item == Item.MyLittleUnicorn || $.higherThing?.item == Item.BookOfRevelations || $.higherThing?.item == Item.TheNail || $.higherThing?.item == Item.WeNeedToGoDeeper || $.higherThing?.item == Item.DeckOfCards || $.higherThing?.item == Item.MonstrosTooth || $.higherThing?.item == Item.TheGamekid || $.higherThing?.item == Item.TheBookOfSin || $.higherThing?.item == Item.MomsBottleOfPills || $.higherThing?.item == Item.TheDice || $.higherThing?.item == Item.ThePinkingShears || $.higherThing?.item == Item.TheBean || $.higherThing?.item == Item.MonsterManuel || $.higherThing?.item == Item.DeadSeaScrolls || $.higherThing?.item == Item.RazorBlade || $.higherThing?.item == Item.ForgetMeNow || $.higherThing?.item == Item.APony) {
                    safe(_root.itemCounts)[$.higherThing?.item] = 1;
                    $.chargeFlashTimer = 15;
                    _root.hud?.item?.gotoAndStop?.(8);
                    _root.activeItemId = $.higherThing?.item;
                    safe(_root.savedCharges)[_root.activeItem] = _root.itemCharge;
                    if (_root.activeItem > 0) {
                        if (_root.activeItem == ActiveItem.APony) {
                            safe($.player).isFlying = false;
                        }
                        $.higherThing?.sprite?.gotoAndStop?.(10);
                        itemPicture = $.higherThing?.sprite?.sprite;
                        itemPicture?.sprite?.gotoAndPlay?.(1);
                        $.tmp11 = _root.activeItem + $.getActiveItemOffset(_root.activeItem);
                        itemPicture?.sprite?.sprite?.gotoAndStop?.($.tmp1);
                        _root.activeItem = $.higherThing?.item - $.getItemIdOffset($.higherThing?.item);
                        safe($.higherThing).item = $.tmp11;
                        safe($.higherThing).isEmpty = false;
                        safe($.higherThing).isFinished = false;
                        safe($.higherThing).isEnding = false;
                        $.higherThing?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.higherThing?.item);
                    } else {
                        _root.activeItem = $.higherThing?.item - $.getItemIdOffset($.higherThing?.item);
                    }
                    if (_root.activeItem != ActiveItem.PillsHere) {
                        _root.itemCharge = _root.savedCharges?.[_root.activeItem];
                        if ($.itemCounts?.[Item.NineVolt]) {
                            _root.itemCharge = Math.max(0.334, _root.itemCharge);
                        }
                    }
                } else {
                    if ($.higherThing?.sprite?._currentframe != 10 && $.higherThing?.kind == Kind.Pickup) {
                        $.higherThing?.sprite?.gotoAndStop?.(11);
                    }
                    _root.passiveItems?.push?.($.higherThing?.item);
                    if (!$.isOrdinaryItem($.higherThing?.item) && !$.isDevilRoom) {
                        if ($.higherThing?.item == Item.MyReflection) {
                            _root.powerItemScore += 0.2;
                        } else {
                            _root.powerItemScore++;
                        }
                        $.debugMessage = _root.powerItemScore;
                    }
                }
                if (!($.higherThing?.item < 50) && $.higherThing?.item < 54) {
                    $.wearCostume?.($.higherThing?.item - 48);
                } else {
                    switch ($.higherThing?.item) {
                        case Item.Boom:
                            _root.bombs += 10;
                            $.wearCostume?.(30);
                            break;
                        case Item.SkeletonKey:
                            _root.keys = 99;
                            $.wearCostume?.(14);
                            break;
                        case Item.ADollar:
                            _root.coins = 99;
                            break;
                        case Item.AQuarter:
                            _root.coins += 25;
                    }
                }
                if ($.higherThing?.item == Item.CupidsArrow) {
                    $.wearCostume?.(6);
                }
                if ($.higherThing?.item == Item.GrowthHormones) {
                    $.wearCostume?.(8);
                }
                if ($.higherThing?.item == Item.CharmOfTheVampire) {
                    _root.headLook = 15;
                }
                if ($.higherThing?.item == Item.ChocolateMilk) {
                    _root.weaponLook = 13;
                }
                $.lastItemFrame = $.roomFrame;
                if (!eq($.higherThing, $.player)) {
                    if ($.higherThing?.sprite?._currentframe == 10) {
                        safe($.higherThing).isEnding = false;
                    } else {
                        safe($.higherThing).isFinished = true;
                    }
                }
                if (!(_root.itemCounts?.[Item.MaxsHead] + _root.itemCounts?.[Item.TammysHead] + _root.itemCounts?.[Item.BobsRottenHead] + Math.max(0, _root.itemCounts?.[Item.DeadCat]) < 1.1)) {
                    safe(_root.unlocks)[Unlock.Parasite] = true;
                }
                if (!(_root.itemCounts?.[Item.TheVirus] + _root.itemCounts?.[Item.RoidRage] + _root.itemCounts?.[Item.GrowthHormones] < 2)) {
                    safe(_root.unlocks)[Unlock.CommonCold] = true;
                }
                if (_root.itemCounts?.[Item.MomsEye] && !(_root.itemCounts?.[Item.MomsLipstick] + _root.itemCounts?.[Item.MomsHeels] + _root.itemCounts?.[Item.MomsBra] + _root.itemCounts?.[Item.MomsPad] < 1)) {
                    safe(_root.unlocks)[Unlock.MomsContact] = true;
                }
            } else {
                safe($.higherThing).isEnding = false;
            }
            $.hasNoEffect = false;
        };
        /** Makes Isaac and everything of his (kinds up to 3: tears and familiars) invisible. */
        $.hidePlayerThings = function hidePlayerThings(): void {
            safe($.player)._visible = false;
            for ($.index of keys($.things)) {
                $.other = $.things?.[$.index];
                if (!($.other?.kind > 3)) {
                    safe($.other)._visible = false;
                }
            }
        };
        /**
         * Shows the small line of text at the right side of the screen, 10 pixels for each letter. Nothing for 0, which the list of
         * texts uses for items without one. text is reused for its letters.
         */
        $.showSubtitle = function showSubtitle(text: any): void {
            if (text != 0) {
                safe(_root.subtitle)._visible = text != 0;
                _root.subtitle?.gotoAndPlay?.(1);
                safe(_root.subtitle).caption = text;
                text = text?.split?.("");
                safe(_root.subtitle)._x = 620 - text?.length * 10;
            }
        };
        /** Freezes a monster for 70 frames, Isaac as a boss (102) for 25, unless it is frozen already. */
        $.freezeThing = function freezeThing(thing: Thing): void {
            if (thing?.freezeTimer < 0 || !thing?.freezeTimer) {
                safe(thing).freezeTimer = 70;
                // BUG OF THE ORIGINAL: Misprint: `freez` instead of `frezz`, the timer that the lines above have set. The result is not a
                // number. Effect: None in the game: `updateTint` in the next line writes the right frame.
                safe(thing).tintEndFrame = Math.round($.roomFrame + (settings.fixBugs ? thing?.freezeTimer : thing?.freez) + 1);
                $.updateTint(thing);
            }
        };
        /**
         * What a hit of a tear or laser may do besides damage: freeze (item 110), call blue flies (151 or Guppy), poison (103, some
         * tears), slow (89, baby 3, some tears). Chains such as Larry Jr. freeze as a whole.
         */
        $.applyTearEffects = function applyTearEffects(thing: Thing): void {
            if ($.itemCounts?.[Item.MomsContacts] && !$.lowerThing?.babyKind && random(5) == 0 && !thing?.momPart) {
                if (thing?.segmentNumber) {
                    for ($.j of keys($.chubSegments)) {
                        $.freezeThing($.chubSegments?.[$.j]);
                    }
                }
                if (thing?.wormSegment == 6) {
                    for ($.j of keys($.scolexSegments)) {
                        $.freezeThing($.scolexSegments?.[$.j]);
                    }
                } else if (!thing?.wormSegment) {
                    $.freezeThing(thing);
                }
                if (thing?.kind == Kind.LarryJr) {
                    $.other = thing;
                    while ($.other?.linked) {
                        $.other = $.other?.linked;
                        $.freezeThing($.other);
                    }
                    $.other = thing;
                    while ($.other?.linked2) {
                        $.other = $.other?.linked2;
                        $.freezeThing($.other);
                    }
                }
            }
            if ($.itemCounts?.[Item.TheCommonCold] && !$.lowerThing?.babyKind && random(4) == 0) {
                if (thing?.poisonTimer > 20) {
                    safe(thing).poisonTimer += 40;
                } else {
                    safe(thing).poisonTimer = 60;
                }
                safe(thing).poisonDamage = 2;
                safe(thing).tintEndFrame = Math.round($.roomFrame + 60);
                $.updateTint(thing);
            }
            if (either($.itemCounts?.[Item.SpiderBite] && random(4) == 0, $.lowerThing?.babyKind == 3 && random(2) == 0)) {
                if ($.lowerThing?.babyKind == 3) {
                    $.setTint(thing, 0.5, 0.5, 0.5, -100, -100, -100);
                    safe(thing).slowKind = 2;
                } else {
                    $.setTint(thing, 0.5, 0.5, 0.5, 150, 150, 150);
                    safe(thing).slowKind = 1;
                }
                safe(thing).slowTimer = 60;
                safe(thing).tintEndFrame = Math.round($.roomFrame + 60);
            }
        };
        /**
         * Isaac takes a pill (1 to 6), card or trinket (29 to 68) and drops the one he had. The argument is a pickup, or 4 for a random
         * pill, 3 for a random card, above 7 the id itself. A second trinket fits only with item 139, and the Tick (53) can not be put
         * down.
         */
        $.takePocketItem = function takePocketItem(pickup: any): void {
            if (pickup > 7) {
                $.tmp2 = pickup;
            } else if (pickup == 4) {
                $.tmp2 = random(6) + 1;
            } else if (pickup == 3) {
                $.tmp2 = 7 + random(22);
            } else {
                $.tmp2 = pickup?.subtype;
            }
            if ($.tmp2 < 7) {
                $.showTitle("Pills here!");
                _root.playSound("shellgame" + random(2) + ".wav");
                safe(_root.collectedItems)[43] = true;
            } else {
                safe(_root.collectedItems)[61] = true;
                $.showCardName($.tmp2);
                _root.playSound("Book Page Turn 12.wav", 100);
            }
            if (_root.heldPillOrCard > 0) {
                $.tmp1 = _root.heldPillOrCard;
                _root.heldPillOrCard = $.tmp2;
                if (pickup == 3 || pickup == 4) {
                    pickup = $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 0, Kind.CardPickup);
                }
                pickup?.sprite?.gotoAndStop?.(7);
                safe(pickup).subtype = $.tmp1;
                safe(pickup).isEnding = false;
                safe(pickup).isFinished = false;
                safe(pickup).frame = $.roomFrame + 10;
                pickup?.sprite?.sprite?.gotoAndStop?.(3);
                if ($.higherThing?.positionY > 0) {
                    safe(pickup).velocityY -= -Math.min($.player?.positionY - $.higherThing?.positionY, 0) * 0.5;
                }
            } else {
                if (pickup == 3 || pickup == 4) {
                    $.pilll = true;
                }
                _root.heldPillOrCard = $.tmp2;
                pickup?.sprite?.sprite?.gotoAndStop?.(2);
            }
            _root.hud?.pillLabel?.gotoAndStop?.(2);
            $.player?.sprite?.gotoAndStop?.(4);
            safe($.player).item = Item.PillsHere;
            safe($.player).pocketPicture = _root.heldPillOrCard;
        };
        /**
         * What happens when `$.lowerThing` and `$.higherThing` touch, by their kinds: Isaac is hurt, takes pickups, uses machines, buys,
         * opens chests, leaves the floor; parts of Envy grow together. Sets `$.hasNoEffect` when they shall not push each other.
         */
        $.handleContact = function handleContact(): void {
            if (($.lowerThing?.kind == Kind.Pooter || $.lowerThing?.kind == Kind.AttackFly) && $.higherThing?.kind == Kind.Gurdy) {
                $.hasNoEffect = true;
                safe($.lowerThing).velocityX += $.vectorX * 0.01;
                safe($.lowerThing).velocityY += $.vectorY * 0.01;
            }
            if ($.higherThing?.kind == Kind.Bomb) {
                if ($.lowerThing?.isFly || $.lowerThing?.isGuardianAngel || $.lowerThing?.meatLevel < 3) {
                    $.hasNoEffect = true;
                }
            }
            if ($.lowerThing?.kind == Kind.Boil && $.higherThing?.kind == Kind.Boil) {
                safe($.higherThing).isEnding = true;
                $.hasNoEffect = true;
            }
            if ($.lowerThing?.kind == Kind.Boil && $.higherThing?.kind == Kind.Gurdy) {
                $.hasNoEffect = true;
            }
            if ($.lowerThing?.isFly || $.lowerThing?.meatLevel || $.lowerThing?.birdType || $.lowerThing?.launchState || $.lowerThing?.isGuardianAngel) {
                switch ($.higherThing?.kind) {
                    case Kind.EnemyShot:
                    case Kind.Fly:
                    case Kind.Pooter:
                    case Kind.AttackFly:
                        safe($.higherThing).isEnding = true;
                }
            } else if (eq($.lowerThing, $.player) && !$.hasNoEffect) {
                $.isFullHeartHit = false;
                switch ($.higherThing?.kind) {
                    case Kind.Dople:
                        $.hasNoEffect = true;
                        break;
                    case Kind.Puddle:
                        $.hasNoEffect = true;
                    case Kind.Spitty:
                    case Kind.Brain:
                    case Kind.Globin:
                    case Kind.Chub:
                    case Kind.Mom:
                    case Kind.Sloth:
                    case Kind.Lust:
                    case Kind.Wrath:
                    case Kind.Gluttony:
                    case Kind.Greed:
                    case Kind.Pride:
                    case Kind.Peep:
                    case Kind.Membrain:
                    case Kind.Scolex:
                    case Kind.Famine:
                    case Kind.Pestilence:
                    case Kind.War:
                    case Kind.Death:
                    case Kind.Loki:
                    case Kind.Fistula:
                    case Kind.Blastocyst:
                    case Kind.BlastocystMedium:
                    case Kind.BlastocystSmall:
                    case Kind.Leech:
                    case Kind.ParaBite:
                    case Kind.Fred:
                    case Kind.Membrain:
                    case Kind.TheFallen:
                    case Kind.HeadlessHorseman:
                    case Kind.HorsemanHead:
                    case Kind.Satan:
                        if (!($.freezeTimer > 0)) {
                            $.isFullHeartHit = true;
                        }
                        if ($.higherThing?.kind == Kind.Scolex && $.higherThing?.heightOffset < -30) {
                            $.hasNoEffect = true;
                            break;
                        }
                    case Kind.Gaper:
                    case Kind.Gusher:
                    case Kind.Horf:
                    case Kind.Clotty:
                    case Kind.Unnamed17:
                    case Kind.AttackFly:
                    case Kind.LarryJr:
                    case Kind.Monstro:
                    case Kind.Maggot:
                    case Kind.BoomFly:
                    case Kind.Charger:
                    case Kind.Maw:
                    case Kind.Hopper:
                    case Kind.Leaper:
                    case Kind.MrMaw:
                    case Kind.Gurdy:
                    case Kind.HangingMaw:
                    case Kind.Baby:
                    case Kind.Vis:
                    case Kind.Guts:
                    case Kind.Knight:
                    case Kind.MonstroII:
                    case Kind.Poky:
                    case Kind.Envy:
                    case Kind.FlamingHopper:
                    case Kind.Lump:
                    case Kind.Eye:
                    case Kind.Sucker:
                    case Kind.DukeOfFlies:
                    case Kind.FistulaMedium:
                    case Kind.FistulaSmall:
                    case Kind.BlastocystMedium:
                    case Kind.BlastocystSmall:
                    case Kind.Embryo:
                    case Kind.Gemini:
                    case Kind.Moter:
                        // @ts-expect-error Superfluous: a shot never gets here, it is not in the list above.
                        if ($.higherThing?.kind == Kind.EnemyShot && $.higherThing?.dealsFullHeart) {
                            $.isFullHeartHit = true;
                        }
                        $.isFullHeartHit = !!($.isFullHeartHit || $.higherThing?.isChampion || $.current?.championType == 7 || $.current?.championType == 2);
                        if (!($.freezeTimer > 0) && !($.ponyChargeTimer > 0)) {
                            if ($.isFullHeartHit) {
                                $.hurtPlayer(1, $.higherThing?.kind);
                            } else {
                                $.hurtPlayer(0.5, $.higherThing?.kind);
                            }
                        }
                        if ($.higherThing?.diesOnContact) {
                            safe($.higherThing).isEnding = true;
                        }
                    case Kind.Fly:
                    case Kind.Pooter:
                    case Kind.Host:
                    case Kind.Boil:
                    case Kind.Mulligan:
                        if (($.itemCounts?.[Item.TheVirus] || $.unicornTimer > 0 || $.demonForm > 0 || $.ponyChargeTimer > 0) && !($.higherThing?.touchImmuneUntil > $.roomFrame)) {
                            safe($.higherThing).touchImmuneUntil = $.roomFrame + 30;
                            if ($.ponyChargeTimer > 0) {
                                $.hasNoEffect = true;
                            }
                            if ($.itemCounts?.[Item.TheVirus]) {
                                safe($.higherThing).poisonTimer = 60;
                                safe($.higherThing).poisonDamage = 3.5;
                                $.hurtThing($.higherThing, 30);
                            } else {
                                $.hurtThing($.higherThing, 40);
                            }
                        }
                }
            }
            if ($.higherThing?.kind == Kind.Bomb) {
                if ($.roomFrame - $.higherThing?.lastActionFrame < 4) {
                    $.hasNoEffect = true;
                    safe($.higherThing).lastActionFrame = $.roomFrame;
                } else {
                    safe($.higherThing).velocityX += $.lowerThing?.velocityX * 0.4;
                    safe($.higherThing).velocityY += $.lowerThing?.velocityY * 0.4;
                }
            }
            if ($.lowerThing?.kind == Kind.Bomb && $.higherThing?.kind != Kind.Scolex) {
                safe($.lowerThing).velocityX *= 0.9;
                safe($.lowerThing).velocityY *= 0.9;
                safe($.higherThing).velocityX *= 0.2;
                safe($.higherThing).velocityY *= 0.2;
            }
            if ($.higherThing?.kind == Kind.Poky && $.lowerThing?.kind != Kind.Poky) {
                // @ts-expect-error Superfluous: always true, only pokies get here.
                if ($.higherThing?.kind != Kind.Loki) {
                    $.hurtThing($.lowerThing, 20);
                }
            }
            if ($.higherThing?.kind == Kind.Death && $.higherThing?.isHorse && $.lowerThing?.kind != Kind.Death) {
                $.hurtThing($.lowerThing, 20);
            }
            if ($.higherThing?.kind == Kind.Mom && $.lowerThing?.kind != Kind.Mom && $.roomFrame - $.lowerThing?.frame > 10) {
                $.hurtThing($.lowerThing, 20);
            }
            if ($.lowerThing?.kind == Kind.Poky && $.higherThing?.kind != Kind.Poky) {
                $.hurtThing($.higherThing, 20);
            }
            if ($.higherThing?.kind == Kind.Famine && $.higherThing?.sprite?._currentframe == 7) {
                $.hurtThing($.lowerThing, 20);
            }
            if ($.higherThing?.kind == Kind.Chub && $.chubSegments?.[1]?.currentAction == 2) {
                if ($.lowerThing?.kind == Kind.Charger) {
                    $.hurtThing($.lowerThing, 20);
                }
                if ($.higherThing?.segmentNumber == 1 && $.lowerThing?.kind == Kind.Bomb) {
                    _root.playSound("SMB_large_chews_4.wav");
                    safe($.lowerThing).isFinished = true;
                    safe($.higherThing).currentAction = 4;
                    safe($.higherThing).carriedBomb = 0;
                    $.hasNoEffect = true;
                }
            }
            if (eq($.lowerThing, $.player) && $.higherThing?.kind == Kind.Pickup && !$.higherThing?.isEnding) {
                if (!(_root.keys < 1) || $.higherThing?.sprite?._currentframe != 6) {
                    $.hasNoEffect = true;
                    if ($.higherThing?.sprite?._currentframe < 7 && ($.higherThing?.subtype != 3 || $.higherThing?.sprite?._currentframe != 4)) {
                        $.higherThing?.sprite?.sprite?.gotoAndStop?.(2);
                    }
                    safe($.higherThing).isEnding = true;
                    switch ($.higherThing?.sprite?._currentframe) {
                        case 34:
                            _root.roomLayouts = undefined;
                            $.leaveRoom();
                            _root.exitDoor = undefined;
                            $.tmp1 = Math.min(9 + _root.saveFile?.data?.wins, 21);
                            if ($.tmp1 == 20) {
                                $.tmp1 = 21;
                            }
                            if (_root.floorNumber == 9) {
                                $.tmp1 = 22;
                            }
                            _root.gotoAndStop($.tmp1);
                            if (gone($)) return;
                            safe($.higherThing).isEnding = false;
                            $.hasNoEffect = false;
                            break;
                        case 1:
                            if ($.higherThing?.subtype == 3) {
                                _root.soulHearts++;
                            } else if ($.player?.hp < $.player?.maxHp) {
                                if ($.higherThing?.subtype != 2) {
                                    safe($.player).hp++;
                                    $.heartFlashTimer = 7;
                                } else {
                                    safe($.player).hp += 0.5;
                                    $.heartFlashTimer = 5;
                                }
                            } else {
                                $.hasNoEffect = false;
                                safe($.higherThing).isEnding = false;
                                $.higherThing?.sprite?.sprite?.gotoAndStop?.(1);
                            }
                            if ($.higherThing?.subtype == 3) {
                                _root.playSound("Holy.mp", 100);
                            } else if ($.hasNoEffect) {
                                _root.playSound("boss2_bubbles" + random(2) + ".wav", 100);
                            }
                            break;
                        case 2:
                            if ($.higherThing?.subtype != 2) {
                                _root.coins++;
                                _root.playSound("pennypickup.mp");
                            } else {
                                _root.coins += 5;
                                $.showSubtitle("a Nickel");
                                _root.playSound("nickelpickup.mp");
                            }
                            break;
                        case 3:
                            _root.keys++;
                            _root.playSound("KeyPickup_Gauntlet.wav", 85);
                            break;
                        case 4:
                            if ($.higherThing?.subtype == 3) {
                                $.hasNoEffect = false;
                                safe($.higherThing).isEnding = false;
                            } else if ($.higherThing?.subtype != 2) {
                                _root.bombs++;
                            } else {
                                _root.bombs += 2;
                                $.showSubtitle("1 + 1 free");
                            }
                            if ($.hasNoEffect) {
                                _root.playSound("fetus_feet" + random(2) + ".wav", 100);
                            }
                            break;
                        case 5:
                            // BUG OF THE ORIGINAL: Wrong name: `chestopenchestopen` instead of `chestopen`, the chest that is being opened.
                            // Nothing sets it. Effect: A chest that is touched in the same frame as a golden one takes its place: the key
                            // is gone and the content too.
                            if (!$.higherThing?.isEmpty && (settings.questionableFixes ? $.openingContainer : $.chestopenchestopen) == undefined) {
                                _root.playSound("Chest_Open.mp", 100);
                                $.openingContainer = $.higherThing;
                            }
                            $.hasNoEffect = false;
                            safe($.higherThing).isEnding = false;
                            break;
                        case 6:
                            if (!(_root.keys < 1) && !$.higherThing?.isEmpty && $.openingContainer == undefined) {
                                _root.playSound("Unlock00.wav", 100);
                                _root.keys--;
                                $.openingContainer = $.higherThing;
                                _root.playSound("Chest_Open.mp", 100);
                            }
                            $.hasNoEffect = false;
                            safe($.higherThing).isEnding = false;
                            break;
                        case 7:
                            if ($.roomFrame - $.higherThing?.frame > 0) {
                                $.takePocketItem($.higherThing);
                            } else {
                                safe($.higherThing).isEnding = false;
                                safe($.higherThing).frame = $.roomFrame + 10;
                            }
                            break;
                        case 8:
                            if ($.higherThing?.subtype == 1) {
                                if (!$.higherThing?.isInUse && !$.higherThing?.isBroken) {
                                    if (_root.floorNumber > 6 && $.player?.hp < 1 && _root.soulHearts > 0 && $.player?.maxHp > 0) {
                                        _root.soulHearts -= 0.5;
                                        safe($.player).hp += 0.5;
                                    }
                                    if ($.player?.hp > 0.5 || !(_root.soulHearts > 0)) {
                                        $.tmp11 = _root.soulHearts;
                                        _root.soulHearts = 0;
                                        $.hurtPlayer(0.5, 201);
                                        _root.soulHearts = $.tmp11;
                                    } else {
                                        $.hurtPlayer(0.5, 201);
                                    }
                                    safe(_root.saveFile?.data).pill++;
                                    if (_root.saveFile?.data?.pill > 20) {
                                        safe(_root.unlocks)[Unlock.MomsPillBottle] = true;
                                    }
                                    _root.playSound("bloodbank touched.wav", 90);
                                    $.higherThing?.sprite?.sprite?.gotoAndStop?.(33);
                                    $.higherThing?.sprite?.sprite?.sprite?.gotoAndPlay?.(1);
                                    safe($.higherThing).isInUse = true;
                                    $.machineBusyUntil = $.roomFrame + 100;
                                    safe($.higherThing).wtf = false;
                                }
                            } else {
                                if ($.higherThing?.subtype == 10) {
                                    if ($.higherThing?.isInUse && $.higherThing?.sprite?.sprite?.sprite?._currentframe > 110) {
                                        if (Math.abs($.vectorX) < 13) {
                                            $.higherThing?.sprite?.sprite?.gotoAndStop?.(44);
                                        } else if ($.higherThing?.positionX > $.lowerThing?.positionX) {
                                            $.higherThing?.sprite?.sprite?.gotoAndStop?.(43);
                                        } else {
                                            $.higherThing?.sprite?.sprite?.gotoAndStop?.(45);
                                        }
                                        safe($.higherThing).wtf = false;
                                        $.machineBusyUntil = $.roomFrame + 15;
                                    }
                                }
                                if (!(_root.coins < 1) && !$.higherThing?.isInUse && !$.higherThing?.isBroken && ($.higherThing?.subtype != 10 || $.higherThing?.positionY - $.lowerThing?.positionY < 0)) {
                                    _root.coins--;
                                    if ($.higherThing?.subtype == 10) {
                                        $.higherThing?.sprite?.sprite?.gotoAndStop?.(42);
                                        safe($.higherThing).shellPrize = random(4);
                                        if (random(13) == 0 && !$.itemCounts?.[Item.Skatole]) {
                                            safe($.higherThing).shellPrize = 5;
                                        }
                                    } else if ($.higherThing?.subtype > 1) {
                                        $.higherThing?.sprite?.sprite?.gotoAndStop?.(37);
                                    } else {
                                        _root.playSound("Coin_Slot.mp", 100);
                                        $.higherThing?.sprite?.sprite?.gotoAndStop?.(2);
                                    }
                                    safe($.higherThing).isInUse = true;
                                    $.machineBusyUntil = $.roomFrame + 100;
                                }
                            }
                            safe($.higherThing).isEnding = false;
                            $.hasNoEffect = false;
                            break;
                        case 9:
                            if ($.higherThing?.sprite?.sprite?._currentframe > 10 && $.higherThing?.sprite?.sprite?._currentframe < 24 && $.higherThing?.isOpen) {
                                safe($.player)._visible = false;
                                $.trapdoorX = $.higherThing?.positionX;
                                $.exitY = $.higherThing?.positionY;
                                $.higherThing?.sprite?.sprite?.gotoAndPlay?.(25);
                            }
                            safe($.higherThing).isEnding = false;
                            break;
                        case 15:
                            $.tmp1 = [0, 3, 5, 5, 15, 2, 3, 3, 7, 1, 2, 3, 5, 5, 0, 0, 3, 3];
                            $.tmp1 = $.tmp1?.[$.higherThing?.sprite?.sprite?._currentframe];
                            if (!(_root.coins < $.tmp1) && !$.isDevilRoom || $.isDevilRoom && (!(_root.soulHearts < 3) || $.higherThing?.sprite?.sprite?._currentframe != 11)) {
                                if ($.isDevilRoom) {
                                    _root.devilDealCount++;
                                    if (_root.devilDealCount > 1) {
                                        safe(_root.unlocks)[Unlock.Eve] = true;
                                    }
                                    if ($.tmp1 == 3) {
                                        $.invulnerableUntil = -100;
                                        if (!(_root.soulHearts < 3)) {
                                            $.hurtPlayer(3, 200);
                                        } else {
                                            $.hurtPlayer(3, 200);
                                        }
                                    } else {
                                        safe(_root.itemCounts)[Item.Lunch] -= $.tmp1;
                                        safe($.itemCounts)[Item.Lunch] = _root.itemCounts?.[Item.Lunch];
                                        $.invulnerableUntil = -100;
                                        $.tmp11 = _root.soulHearts;
                                        $.tmp2 = $.tmp1 - $.player?.maxHp + $.player?.hp;
                                        safe($.player).maxHp -= $.tmp1;
                                        $.hurtPlayer(Math.max(0, $.tmp2), 200);
                                        if ($.player?.maxHp > 0 || $.tmp11 > 0 && !($.player?.maxHp < 0)) {
                                            _root.soulHearts = $.tmp11;
                                        } else {
                                            $.tmp11 = 0;
                                            _root.soulHearts = 0;
                                            // BUG OF THE ORIGINAL: The hit for the price comes first, and after a hit nothing hurts Isaac
                                            // for a while. So the deadly one right after it does nothing, but the soul hearts are gone
                                            // already. The Eternal Edition sets `lasth` back between the two. Effect: A deal with the devil
                                            // for two red hearts with room for only one, and with soul hearts: Isaac should die, but he
                                            // lives on without any heart, the place of the hearts is empty, and the next hit of any kind
                                            // kills him.
                                            if (settings.questionableFixes) {
                                                $.invulnerableUntil = -100;
                                            }
                                            $.hurtPlayer(10, 200);
                                        }
                                    }
                                    _root.jingle = _root.playSound("isaacsatanitemget.mp", 100);
                                    $.savedPlayerFrame = $.player?.sprite?._currentframe;
                                } else {
                                    _root.coins -= $.tmp1;
                                }
                                safe($.higherThing).isFinished = true;
                                switch ($.higherThing?.sprite?.sprite?._currentframe) {
                                    case 12:
                                    case 16:
                                        _root.keys++;
                                        _root.playSound("KeyPickup_Gauntlet.wav", 85);
                                        $.player?.sprite?.gotoAndStop?.(4);
                                        safe($.player).item = 202;
                                        break;
                                    case 13:
                                    case 17:
                                        _root.soulHearts++;
                                        _root.playSound("Holy.mp", 100);
                                        $.player?.sprite?.gotoAndStop?.(4);
                                        safe($.player).item = 203;
                                        break;
                                    case 1:
                                    case 5:
                                        _root.playSound("boss2_bubbles" + random(2) + ".wav", 100);
                                        safe($.player).hp++;
                                        $.player?.sprite?.gotoAndStop?.(4);
                                        safe($.player).item = 200;
                                        break;
                                    case 3:
                                    case 7:
                                        $.takePocketItem($.higherThing);
                                        break;
                                    case 2:
                                    case 6:
                                        _root.bombs++;
                                        _root.playSound("fetus_feet" + random(2) + ".wav", 100);
                                        $.player?.sprite?.gotoAndStop?.(4);
                                        safe($.player).item = 201;
                                        break;
                                    case 4:
                                    case 8:
                                    case 9:
                                    case 10:
                                    case 11:
                                        $.collectItem();
                                }
                                if ($.isDevilRoom && !($.player?.hp > 0)) {
                                    $.player?.sprite?.gotoAndStop?.($.savedPlayerFrame);
                                }
                            } else {
                                safe($.higherThing).isEnding = false;
                            }
                            break;
                        case 10:
                            $.collectItem();
                    }
                }
            }
        };
        /**
         * Two things touch. Handles each pair once in a frame: orders them by kind into `$.lowerThing` and `$.higherThing`, damage by
         * tears and familiars, then pushes them apart by their mass.
         */
        $.collideThings = function collideThings(firstIndex: Index, secondIndex: number): void {
            $.current = $.things?.[firstIndex];
            $.other = $.things?.[secondIndex];
            if ($.current?.kind != Kind.Tear || $.other?.kind != Kind.Tear) {
                $.tmp1 = Math.max(firstIndex, secondIndex);
                $.tmp2 = Math.min(firstIndex, secondIndex);
                if ($.testedPairs?.getPixel?.($.tmp1, $.tmp2) == 0) {
                    $.testedPairs?.setPixel?.($.tmp1, $.tmp2, 1);
                    $.hasNoEffect = false;
                    if ($.current?.kind > $.other?.kind) {
                        $.lowerThing = $.other;
                        $.higherThing = $.current;
                    } else {
                        $.lowerThing = $.current;
                        $.higherThing = $.other;
                    }
                    if ($.higherThing?.kind == Kind.Chub && $.lowerThing?.kind == Kind.Chub) {
                        $.hasNoEffect = true;
                    }
                    if ($.lowerThing?.kind == Kind.Pickup && $.higherThing?.kind != Kind.Pickup) {
                        $.hasNoEffect = true;
                    }
                    if ($.higherThing?.kind < 4) {
                        $.hasNoEffect = true;
                    }
                    if ($.higherThing?.kind == Kind.Pickup && !eq($.lowerThing, $.player)) {
                        $.hasNoEffect = true;
                    }
                    if ($.lowerThing?.kind == Kind.EnemyShot || $.higherThing?.kind == Kind.EnemyShot && (!eq($.lowerThing, $.player) && !$.lowerThing?.isFly && !$.lowerThing?.meatLevel && !$.lowerThing?.isGuardianAngel && !$.lowerThing?.birdType)) {
                        $.hasNoEffect = true;
                    }
                    if ($.lowerThing?.passesThroughEnemies || $.higherThing?.passesThroughEnemies && !eq($.lowerThing, $.player) && $.lowerThing?.kind != Kind.Tear && !$.lowerThing?.dealsContactDamage) {
                        $.hasNoEffect = true;
                    }
                    if ($.lowerThing?.kind == Kind.Poky && $.higherThing?.passesThroughEnemies || $.higherThing?.kind == Kind.Poky && $.lowerThing?.passesThroughEnemies) {
                        $.hasNoEffect = false;
                    }
                    if ($.lowerThing?.kind == Kind.Poky && $.higherThing?.kind == Kind.Loki) {
                        $.hasNoEffect = true;
                    }
                    if (eq($.current?.frame, $.roomFrame) || eq($.other?.frame, $.roomFrame)) {
                        $.hasNoEffect = true;
                    }
                    if ($.lowerThing?.birdType && $.higherThing?.kind == Kind.Bomb) {
                        $.hasNoEffect = true;
                    }
                    if (!$.hasNoEffect && !$.current?.isEnding && !$.other?.isEnding) {
                        $.vectorX = $.other?.positionX - $.current?.positionX;
                        $.hitRadius = $.reach = $.radii?.[Math.round($.current?.kind)] + $.radii?.[Math.round($.other?.kind)];
                        if ($.higherThing?.kind == Kind.Pickup && ($.higherThing?.subtype == 10 && $.higherThing?.sprite?._currentframe == 8 || $.higherThing?.sprite?._currentframe == 34)) {
                            if ($.higherThing?.sprite?._currentframe == 34) {
                                $.hitRadius += 17;
                            } else {
                                $.hitRadius += 28;
                            }
                            $.reach = $.hitRadius;
                        }
                        if (Math.abs($.vectorX) < $.reach) {
                            $.vectorY = $.other?.positionY - $.current?.positionY;
                            if (Math.abs($.vectorY) < $.reach) {
                                $.distance = $.vectorX * $.vectorX + $.vectorY * $.vectorY;
                                if ($.distance > 0 && $.distance < $.reach * $.reach) {
                                    $.handleContact();
                                    if (gone($)) return;
                                    if (!$.hasNoEffect) {
                                        $.isDamagingFamiliar = $.lowerThing?.dealsContactDamage;
                                        if ($.lowerThing?.kind == Kind.Tear || $.isDamagingFamiliar) {
                                            if ($.lowerThing?.launchState) {
                                                $.hasNoEffect = true;
                                            }
                                            $.hasNoEffect = $.higherThing?.kind == Kind.Charger || $.higherThing?.kind == Kind.Knight || $.higherThing?.kind == Kind.Brain || $.higherThing?.kind == Kind.BoomFly || $.higherThing?.kind == Kind.Leech || $.higherThing?.kind == Kind.Scolex;
                                            if ($.lowerThing?.meatLevel > 2) {
                                                $.hasNoEffect = false;
                                            }
                                            if (!$.lowerThing?.alreadyHit?.[$.higherThing?.index]) {
                                                safe($.lowerThing?.alreadyHit)[$.higherThing?.index] = true;
                                                $.aux1 = $.lowerThing?.damage;
                                                if ($.lowerThing?.sprite?._yscale == 135.5) {
                                                    $.aux1 += 25;
                                                }
                                                if ($.higherThing?.kind == Kind.Knight && !$.itemCounts?.[Item.CupidsArrow]) {
                                                    if ($.higherThing?.sprite?.variantSprite?.headPicture?._currentframe == 1 && $.lowerThing?.velocityY < 0) {
                                                        $.aux1 = 0;
                                                    }
                                                    if ($.higherThing?.sprite?.variantSprite?.headPicture?._currentframe == 2 && $.lowerThing?.velocityX < 0) {
                                                        $.aux1 = 0;
                                                    }
                                                    if ($.higherThing?.sprite?.variantSprite?.headPicture?._currentframe == 3 && $.lowerThing?.velocityY > 0) {
                                                        $.aux1 = 0;
                                                    }
                                                    if ($.higherThing?.sprite?.variantSprite?.headPicture?._currentframe == 4 && $.lowerThing?.velocityX > 0) {
                                                        $.aux1 = 0;
                                                    }
                                                }
                                                $.hurtThing($.higherThing, $.aux1);
                                                if ($.lowerThing?.kind == Kind.Tear) {
                                                    $.applyTearEffects($.higherThing);
                                                }
                                            }
                                            if ($.itemCounts?.[Item.CupidsArrow] && !$.lowerThing?.babyKind || $.isDamagingFamiliar || $.lowerThing?.isKnife) {
                                                $.hasNoEffect = true;
                                            } else {
                                                safe($.lowerThing).isEnding = true;
                                                safe($.lowerThing).positionX += $.lowerThing?.velocityX * 0.8;
                                                safe($.lowerThing).positionY += $.lowerThing?.velocityY * 0.8;
                                            }
                                        } else if ($.higherThing?.kind != Kind.Chub && (!eq($.lowerThing, $.player) || $.higherThing?.kind != Kind.Knight && $.higherThing?.kind != Kind.Charger)) {
                                            safe($.current).hasBumped = true;
                                            safe($.other).hasBumped = true;
                                        }
                                        if (!$.hasNoEffect) {
                                            if ($.higherThing?.kind == Kind.EnemyShot && eq($.lowerThing, $.player)) {
                                                safe($.higherThing).isEnding = true;
                                                // Repair of mistake 108 in ORIGINAL-BUGS.md.
                                                if (settings.questionableFixes) {
                                                    if ($.hurtPlayer($.higherThing?.sprite?._xscale > 115 ? 1 : 0.5, $.higherThing?.shooterKind) && $.higherThing?.shooterKind == Kind.Greed) {
                                                        $.pickupToDrop = true;
                                                    }
                                                } else {
                                                    if ($.higherThing?.sprite?._xscale > 115) {
                                                        $.hurtPlayer(1, $.higherThing?.shooterKind);
                                                    } else {
                                                        $.hurtPlayer(0.5, $.higherThing?.shooterKind);
                                                    }
                                                }
                                                // BUG OF THE ORIGINAL: Nothing asks whether the shot has hurt Isaac, `hurtPlayer` tells it.
                                                // Effect: The shots of Greed take coins from Isaac while he is invincible too.
                                                if (settings.questionableFixes ? false : $.higherThing?.shooterKind == Kind.Greed) {
                                                    $.pickupToDrop = true;
                                                }
                                            }
                                            $.massShare = $.current?.mass / ($.current?.mass + $.other?.mass);
                                            $.otherMassShare = 1 - $.massShare;
                                            $.distance = Math.sqrt($.distance);
                                            $.tmp1 = ($.reach - $.distance) / $.distance;
                                            safe($.current).positionX -= $.vectorX * $.otherMassShare * $.tmp1;
                                            safe($.current).positionY -= $.vectorY * $.otherMassShare * $.tmp1;
                                            safe($.other).positionX += $.vectorX * $.massShare * $.tmp1;
                                            safe($.other).positionY += $.vectorY * $.massShare * $.tmp1;
                                            $.relativeVelocityX = $.other?.velocityX - $.current?.velocityX;
                                            $.relativeVelocityY = $.other?.velocityY - $.current?.velocityY;
                                            $.relativeSpeed = $.relativeVelocityX * $.relativeVelocityX + $.relativeVelocityY * $.relativeVelocityY;
                                            if ($.relativeSpeed > 0) {
                                                $.relativeSpeed = Math.sqrt($.relativeSpeed);
                                            } else {
                                                $.relativeSpeed = 0;
                                            }
                                            $.distance = $.relativeSpeed / $.distance;
                                            if ($.relativeSpeed > 2.5) {
                                                // BUG OF THE ORIGINAL: `_root` is missing: the function belongs to the main timeline, the
                                                // room has none of this name. Effect: None any more: the movie has no sounds `bh` and `mh`
                                                // either, so these bumps would be silent anyway. Not repaired: there is nothing to play.
                                                // @ts-expect-error
                                                $.playSound?.("bh");
                                            }
                                            if ($.isItemPush) {
                                                $.distance += 0.5;
                                            }
                                            $.vectorX *= $.distance;
                                            $.vectorY *= $.distance;
                                            safe($.current).pushX -= $.vectorX * $.otherMassShare;
                                            safe($.current).pushY -= $.vectorY * $.otherMassShare;
                                            safe($.other).pushX += $.vectorX * $.massShare;
                                            safe($.other).pushY += $.vectorY * $.massShare;
                                            if ($.isItemPush) {
                                                safe($.higherThing).pushX *= 0.5;
                                                safe($.higherThing).pushY *= 0.5;
                                            }
                                            if ($.lowerThing?.kind == Kind.Tear && ($.higherThing?.kind == Kind.AttackFly || $.higherThing?.kind == Kind.Pooter)) {
                                                safe($.higherThing).velocityX *= 0.5;
                                                safe($.higherThing).velocityY *= 0.5;
                                                safe($.higherThing).velocityX += $.lowerThing?.velocityX * 0.5;
                                                safe($.higherThing).velocityY += $.lowerThing?.velocityY * 0.5;
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            $.isItemPush = false;
        };
        /** Leaves the floor for the next chapter. */
        $.goToNextChapter = function goToNextChapter(): void {
            $.startNextFloor(false);
            if (gone($)) return;
        };
        /**
         * Holds two things at a distance like a rope and lays a leg between them. Never called. The indexes are replaced by the things
         * themselves.
         */
        $.pullTogether = function pullTogether(firstIndex: any, secondIndex: any, ropeLength: number, strength: number, legIndex: any): void {
            if (firstIndex == 0) {
                $.massShare = 0.8;
            } else {
                $.massShare = 1.2;
            }
            $.massShare = 1;
            firstIndex = $.things?.[firstIndex];
            secondIndex = $.things?.[secondIndex];
            legIndex = $.leg?.[legIndex];
            safe(legIndex)._x = firstIndex?._x;
            safe(legIndex)._y = firstIndex?._y;
            $.vectorX = firstIndex?._x - secondIndex?._x;
            $.vectorY = firstIndex?._y - secondIndex?._y;
            safe(legIndex)._rotation = Math.atan(-$.vectorX / $.vectorY) / 3.141592653589793 * 180 + 90;
            if (!($.vectorY < 0)) {
                safe(legIndex)._rotation += 180;
            }
            $.distance = Math.sqrt($.vectorX * $.vectorX + $.vectorY * $.vectorY);
            safe(legIndex)._xscale = $.distance;
            safe(legIndex)._yscale = 50;
            $.vectorX = firstIndex?._x + firstIndex?.velocityX - secondIndex?._x - secondIndex?.velocityX;
            $.vectorY = firstIndex?._y + firstIndex?.velocityY - secondIndex?._y - secondIndex?.velocityY;
            $.distance = Math.sqrt($.vectorX * $.vectorX + $.vectorY * $.vectorY);
            if ($.distance != 0) {
                $.distance = (ropeLength - $.distance) / $.distance;
                $.vectorX *= $.distance * strength;
                $.vectorY *= $.distance * strength;
                safe(firstIndex).velocityX += $.vectorX * $.massShare;
                safe(firstIndex).velocityY += $.vectorY * $.massShare;
                safe(secondIndex).velocityX -= $.vectorX / $.massShare;
                safe(secondIndex).velocityY -= $.vectorY / $.massShare;
            }
        };
        /**
         * Plays an animation one frame further, slowed things only every second frame. At its last frame it returns the frame of the
         * clip around it, and puts that clip back to frame 1 unless staysAtEnd is set. Without a clip it takes the animation of
         * `$.current`.
         */
        $.playNextFrame = function playNextFrame(clip: MovieClip, staysAtEnd: boolean): number | undefined {
            if (clip == undefined) {
                clip = $.current?.sprite?.sprite;
            }
            if (!$.current?.isTimeAffected || !($.enemySlowTimer > 0) || $.roomFrame % 2 == 0) {
                clip?.nextFrame?.();
            }
            if (clip?._currentframe == clip?._totalframes) {
                let finishedFrame = clip?._parent?._currentframe;
                if (!staysAtEnd) {
                    clip?._parent?.gotoAndStop?.(1);
                }
                return finishedFrame;
            }
        };
        /** Shows the walking picture (frame 2) if `$.current` moves, otherwise the standing one (frame 1). Other pictures stay. */
        $.showWalking = function showWalking(speedFactor: number): void {
            safe($.current).usesWalkFrames = true;
            if (!(speedFactor > 0)) {
                speedFactor = 1;
            }
            if ($.current?.sprite?._currentframe < 3) {
                if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) * speedFactor > 2) {
                    $.current?.sprite?.gotoAndStop?.(2);
                } else {
                    $.current?.sprite?.gotoAndStop?.(1);
                }
            }
        };
        /** Lets `$.current` walk to random free places near it. */
        $.wander = function wander(): void {
            safe($.current).lastWanderFrame = $.roomFrame;
            if ($.current?.aimX == undefined) {
                $.tmp1 = 40;
                if ($.current?.kind == Kind.Peep) {
                    $.tmp1 = 80;
                }
                $.tmp1 = $.current?.positionX + $.getRandomVectorPart($.tmp1);
                $.tmp2 = $.current?.positionY + $.getRandomVectorPart();
                if ($.current?.kind == Kind.Peep) {
                    $.tmp1 = Math.min(540, Math.max(120, $.tmp1));
                    $.tmp2 = Math.min(360, Math.max(210, $.tmp2));
                }
                $.tmp1 = $.getTileAt($.tmp1, $.tmp2);
                if ($.tileValues?.[$.tmp1] < 1) {
                    $.getTilePosition($.tmp1);
                    safe($.current).aimX = $.vectorX;
                    safe($.current).aimY = $.vectorY;
                }
            }
            if ($.current?.aimX != undefined) {
                if ($.current?.kind != Kind.Pestilence && ($.current?.kind != Kind.Death || $.current?.sprite?._currentframe < 7) && $.current?.kind != Kind.Embryo && $.current?.kind != Kind.BlastocystSmall) {
                    $.current?.sprite?.gotoAndStop?.(2);
                }
                $.vectorX = $.current?.positionX - $.current?.aimX;
                $.vectorY = $.current?.positionY - $.current?.aimY;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                if (either($.distance < 3, $.getVectorLength($.current?.velocityX, $.current?.velocityY) < 0.2 && random(10) == 0)) {
                    safe($.current).currentAction = 1;
                    safe($.current).aimX = undefined;
                }
                $.distance = 0.5 / $.distance;
                safe($.current).velocityX -= $.vectorX * $.distance;
                safe($.current).velocityY -= $.vectorY * $.distance;
                if ($.current?.kind != Kind.Peep) {
                    $.faceSideways(-$.vectorX);
                }
            }
        };
        /**
         * Lets `$.current` jump: chooses a place at Isaac if he is near, otherwise a random one, and moves only in the middle of the
         * jump. Leapers (34) sometimes start their high jump here.
         */
        $.hopAround = function hopAround(): void {
            if ($.current?.sprite?.sprite?._currentframe == 19) {
                _root.playSound("Meat_impacts_" + random(3) + ".wav");
            }
            if ($.current?.aimX == undefined) {
                $.current?.sprite?.sprite?.gotoAndStop?.(1);
                if ($.current?.kind == Kind.FlamingHopper) {
                    $.tmp1 = random(50);
                } else {
                    $.tmp1 = 0;
                }
                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 130 + $.tmp1 * 1.3)) {
                    $.tmp2 = $.player?.positionY - $.vectorY * $.tmp1 / 200;
                    $.tmp1 = $.player?.positionX - $.vectorX * $.tmp1 / 200;
                    if ($.current?.kind == Kind.FlamingHopper) {
                        $.tmp1 += $.player?.velocityX * 5;
                        $.tmp2 += $.player?.velocityY * 5;
                    }
                } else {
                    $.tmp1 = $.current?.positionX + $.getRandomVectorPart(95 + $.tmp1);
                    $.tmp2 = $.current?.positionY + $.getRandomVectorPart();
                }
                $.tmp1 = Math.min(620, Math.max(20, $.tmp1));
                $.tmp2 = Math.min(447, Math.max(110, $.tmp2));
                $.tmp1 = $.getTileAt($.tmp1, $.tmp2);
                if ($.tileValues?.[$.tmp1] < 1) {
                    $.getTilePosition($.tmp1);
                    safe($.current).aimX = $.vectorX;
                    safe($.current).aimY = $.vectorY;
                }
            }
            if ($.current?.aimX != undefined) {
                $.current?.sprite?.gotoAndStop?.(2);
                $.current?.sprite?.sprite?.nextFrame?.();
                $.vectorX = $.current?.positionX - $.current?.aimX;
                $.vectorY = $.current?.positionY - $.current?.aimY;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                if ($.current?.kind == Kind.FlamingHopper) {
                    $.tmp1 = $.current?.sprite?.sprite?._currentframe - $.distance * 0.6;
                } else {
                    $.tmp1 = $.current?.sprite?.sprite?._currentframe - $.distance * 0.3;
                }
                if ($.current?.sprite?.sprite?._currentframe < 5) {
                    $.vectorX *= 0.1;
                    $.vectorY *= 0.1;
                } else if ($.tmp1 > 30) {
                    $.current?.sprite?.sprite?.prevFrame?.();
                    if ($.tmp1 > 45) {
                        $.current?.sprite?.sprite?.prevFrame?.();
                    }
                }
                // BUG OF THE ORIGINAL: A plus instead of a comma between the two arguments, so the second one is missing. Effect: The speed
                // is always 0.001, so whoever jumps always counts as slow. In Eternal Edition the branch for a fast jump below is never
                // reached because of that.
                if (either($.distance < 10, (settings.questionableFixes ? $.getVectorLength($.current?.velocityX, $.current?.velocityY) : $.getVectorLength($.current?.velocityX + $.current?.velocityY)) < 0.75 && random(10) == 0)) {
                    if ($.current?.sprite?.sprite?._currentframe == $.current?.sprite?.sprite?._totalframes) {
                        safe($.current).aimX = undefined;
                    }
                }
                $.distance = Math.min(3, $.distance * 0.1) / $.distance;
                if ($.current?.kind == Kind.FlamingHopper) {
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.distance *= 2;
                }
                safe($.current).velocityX -= $.vectorX * $.distance;
                safe($.current).velocityY -= $.vectorY * $.distance;
                $.faceSideways(-$.vectorX);
            }
        };
        /** Remembers the tile a thing is on and marks it as occupied, the latter only for Chub (28) and short chains. */
        $.markTile = function markTile(thing: Thing): void {
            let tile = $.getTileAt(thing?.positionX, thing?.positionY);
            if (thing != undefined) {
                safe(thing).tileIndex = tile;
            }
            if ($.chubSegments?.length < 2 || thing?.kind == Kind.Chub) {
                if ($.tileValues?.[tile] < 0.99) {
                    safe($.tileValues)[tile] = 0.9;
                }
            }
        };
        /** Lets `$.current` go from tile to tile along the walls and around blocks. */
        $.crawlAlongWalls = function crawlAlongWalls(speed: number): void {
            if (speed == undefined) {
                speed = 1;
            }
            $.tmp9 = [0, 1, 1, 0, 0, -1, -1, 0, 0, 1];
            if ($.current?.direction == undefined) {
                safe($.current).direction = 0;
                $.tmp2 = 0;
                while ($.tmp2 < 4) {
                    $.tmp2++;
                    $.tmp1 = $.current?.direction * 2;
                    $.tmp3 = $.getTileAt($.current?.positionX + $.tmp9?.[$.tmp1] * $.tileSize, $.current?.positionY + $.tmp9?.[$.tmp1 + 1] * $.tileSize);
                    if ($.tileValues?.[$.tmp3] < 0.95) {
                        safe($.current).direction++;
                    } else {
                        $.tmp2 = 10;
                    }
                }
            }
            safe($.current).velocityX *= 0.6;
            safe($.current).velocityY *= 0.6;
            if ($.current?.aimX == undefined) {
                $.tmp1 = $.current?.direction * 2;
                $.tmp3 = $.getTileAt($.current?.positionX + (-$.tmp9?.[$.tmp1] - $.tmp9?.[$.tmp1 + 1]) * $.tileSize, $.current?.positionY + (-$.tmp9?.[$.tmp1 + 1] + $.tmp9?.[$.tmp1]) * $.tileSize, true);
                $.tmp4 = $.getTileAt($.current?.positionX - $.tmp9?.[$.tmp1 + 1] * $.tileSize, $.current?.positionY + $.tmp9?.[$.tmp1] * $.tileSize, true);
                if ($.tileValues?.[$.tmp3] > 0.95 && $.tileValues?.[$.tmp4] < 0.95 && !$.current?.lastAction) {
                    safe($.current).direction--;
                    safe($.current).lastAction = true;
                } else {
                    $.tmp3 = $.getTileAt($.current?.positionX + $.tmp9?.[$.tmp1] * $.tileSize, $.current?.positionY + $.tmp9?.[$.tmp1 + 1] * $.tileSize);
                    if ($.tileValues?.[$.tmp3] < 0.9) {
                        $.getTilePosition($.tmp3);
                        safe($.current).aimX = $.vectorX;
                        safe($.current).aimY = $.vectorY;
                        safe($.current).lastAction = false;
                    } else {
                        safe($.current).direction++;
                    }
                }
            }
            if ($.current?.direction > 3) {
                safe($.current).direction -= 4;
            }
            if ($.current?.direction < 0) {
                safe($.current).direction += 4;
            }
            if ($.current?.aimX != undefined) {
                $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.current?.aimX, $.current?.aimY, 1000);
                if ($.distance < 5) {
                    safe($.current).aimX = undefined;
                }
                $.distance = speed / $.distance;
                safe($.current).velocityX -= $.vectorX * $.distance;
                safe($.current).velocityY -= $.vectorY * $.distance;
                if ($.current?.aimX != undefined) {
                    if (Math.abs($.vectorX) < Math.abs($.vectorY)) {
                        safe($.current).velocityX *= 0.6;
                        safe($.current).velocityX += ($.current?.aimX - $.current?.positionX) * 0.4;
                        $.vectorX = 0;
                    } else {
                        safe($.current).velocityY *= 0.6;
                        safe($.current).velocityY += ($.current?.aimY - $.current?.positionY) * 0.4;
                        $.vectorY = 0;
                    }
                }
            }
        };
        /**
         * Chooses one of the four directions and how far `$.current` can go there, and writes the way to aimX, aimY as a vector. It does
         * not turn back the way it came, except for one time out of a hundred. Tries up to 20 times.
         */
        $.pickStraightRun = function pickStraightRun(): void {
            $.tmp9 = [0, 1, 1, 0, 0, -1, -1, 0];
            $.tmp10 = 0;
            while ($.current?.aimX == undefined && $.tmp10++ < 10) {
                $.tmp8 = [];
                for ($.k = 0; $.k < 4; $.k++) {
                    $.vectorX = $.tmp9?.[$.k * 2] * $.tileSize;
                    $.vectorY = $.tmp9?.[$.k * 2 + 1] * $.tileSize;
                    $.tmp4 = random(7);
                    $.tmp1 = $.current?.positionX + $.vectorX * $.tmp4;
                    $.tmp2 = $.current?.positionY + $.vectorY * $.tmp4;
                    if ($.tmp1 > 620 || $.tmp1 < 20) {
                        $.tmp1 = false;
                    }
                    if ($.tmp2 > 447 || $.tmp2 < 110) {
                        $.tmp1 = false;
                    }
                    if ($.tmp1) {
                        for ($.i = 1; $.i < $.tmp4; $.i++) {
                            $.tmp1 = $.current?.positionX + $.vectorX * $.i;
                            $.tmp2 = $.current?.positionY + $.vectorY * $.i;
                            $.tmp3 = $.getTileAt($.tmp1, $.tmp2);
                            if ($.tileValues?.[$.tmp3] > 0.3 && ($.tmp10 < 9 || $.tileValues?.[$.tmp3] > 1)) {
                                $.i--;
                                break;
                            }
                        }
                        $.tmp1 = $.current?.positionX + $.vectorX * $.i + $.vectorY;
                        $.tmp2 = $.current?.positionY + $.vectorY * $.i - $.vectorX;
                        $.tmp3 = $.getTileAt($.tmp1, $.tmp2, true);
                        $.tmp1 = $.current?.positionX + $.vectorX * $.i - $.vectorY;
                        $.tmp2 = $.current?.positionY + $.vectorY * $.i + $.vectorX;
                        $.tmp4 = $.getTileAt($.tmp1, $.tmp2, true);
                        if (either($.tileValues?.[$.tmp3] < 0.3 || $.tileValues?.[$.tmp4] < 0.3, random(10) == 0)) {
                            safe($.tmp8)[$.k] = $.i;
                        }
                    } else {
                        safe($.tmp8)[$.k] = 0;
                    }
                }
                $.tmp7 = 0.8;
                $.tmp6 = -1;
                for ($.k of keys($.tmp8)) {
                    if ($.tmp8?.[$.k] > $.tmp7) {
                        $.tmp7 = $.tmp8?.[$.k];
                        $.tmp6 = $.k;
                    }
                }
                if ($.tmp7 < 2 && random(10) == 0) {
                    $.tmp6 = -1;
                }
                if ($.tmp6 > -1) {
                    $.vectorX = $.tmp9?.[$.tmp6 * 2] * $.tileSize;
                    $.vectorY = $.tmp9?.[$.tmp6 * 2 + 1] * $.tileSize;
                    $.tmp3 = Math.abs($.vectorX) > Math.abs($.vectorY);
                    $.tmp1 = $.current?.positionX + $.vectorX * $.tmp7;
                    $.tmp2 = $.current?.positionY + $.vectorY * $.tmp7;
                    $.tmp1 = $.getTileAt($.tmp1, $.tmp2);
                    if ($.tileValues?.[$.tmp1] < 1) {
                        $.getTilePosition($.tmp1);
                        safe($.current).aimX = $.vectorX;
                        safe($.current).aimY = $.vectorY;
                    }
                    if ($.tmp3) {
                        safe($.current).velocityY = 0;
                    } else {
                        safe($.current).velocityX = 0;
                    }
                }
                safe($.current).limitCounter = 0;
            }
        };
        /**
         * Lets `$.current` run in straight lines along the tiles and choose a new direction when it arrives or gets stuck. Takes the
         * vector in aimX, aimY as a point after it has been limited to the room.
         */
        $.runStraight = function runStraight(speed: number): void {
            $.pickStraightRun();
            if ($.current?.aimX != undefined) {
                safe($.current).aimX = Math.min(620, Math.max(20, $.current?.aimX));
                safe($.current).aimY = Math.min(447, Math.max(110, $.current?.aimY));
                $.vectorX = $.current?.positionX + $.current?.velocityX - $.current?.aimX;
                $.vectorY = $.current?.positionY + $.current?.velocityY - $.current?.aimY;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                if ($.distance < 3) {
                    safe($.current).currentAction = 1;
                    safe($.current).positionX = $.current?.aimX;
                    safe($.current).positionY = $.current?.aimY;
                    safe($.current).aimX = undefined;
                } else if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) < 0.6) {
                    if (safe($.current).limitCounter++ > 10) {
                        safe($.current).aimX = undefined;
                    }
                }
                $.distance = speed / $.distance;
                safe($.current).velocityX -= $.vectorX * $.distance;
                safe($.current).velocityY -= $.vectorY * $.distance;
                $.tmp1 = $.getVectorLength($.current?.velocityX, $.current?.velocityY);
                $.distance = $.tileSize / $.tmp1;
                $.vectorX = $.current?.velocityX * $.distance;
                $.vectorY = $.current?.velocityY * $.distance;
                safe($.current).tileAhead = $.getTileAt($.current?.positionX + $.vectorX, $.current?.positionY + $.vectorY);
                if ($.tileValues?.[$.current?.tileAhead] > 0.7 && $.tmp1 > 3) {
                    if (safe($.current).limitCounter++ > 2) {
                        safe($.current).aimX = undefined;
                    }
                }
                if ($.current?.aimX == undefined) {
                    $.pickStraightRun();
                }
            }
        };
        /**
         * `$.current` fires shots in all directions. Without an angle it starts at a random one. Eternal Isaac (102) leaves out the
         * shots that would fly away from the player.
         */
        $.shootRing = function shootRing(x: number, y: number, speed: number, count: number): void {
            let index = Math.random() * 3.141592653589793;
            let loc3 = 3.141592653589793 / count * 2;
            for ($.j = 0; $.j < count; $.j++) {
                index += loc3;
                $.tmp6 = Math.sin(index) * speed;
                $.tmp7 = Math.cos(index) * speed;
                $.shootShot(x, y, 0, $.tmp6, $.tmp7, 0, Kind.EnemyShot, $.current?.kind, true);
            }
        };
        /** `$.current` fires four shots up, down, left and right. With a pattern four diagonal ones too, with 2 only the diagonal ones. */
        $.shootCross = function shootCross(x: number, y: number, speed: number, pattern: boolean | number): void {
            $.gibLoad += 10;
            if (pattern != 2) {
                $.shootShot(x, y, 0, speed, 0, 0, Kind.EnemyShot, $.current?.kind, true);
                $.shootShot(x, y, 0, -speed, 0, 0, Kind.EnemyShot, $.current?.kind, true);
                $.shootShot(x, y, 0, 0, speed, 0, Kind.EnemyShot, $.current?.kind, true);
                $.shootShot(x, y, 0, 0, -speed, 0, Kind.EnemyShot, $.current?.kind, true);
            }
            speed /= 1.4142135623730951;
            if (pattern) {
                $.shootShot(x, y, 0, speed, speed, 0, Kind.EnemyShot, $.current?.kind, true);
                $.shootShot(x, y, 0, -speed, speed, 0, Kind.EnemyShot, $.current?.kind, true);
                $.shootShot(x, y, 0, speed, -speed, 0, Kind.EnemyShot, $.current?.kind, true);
                $.shootShot(x, y, 0, -speed, -speed, 0, Kind.EnemyShot, $.current?.kind, true);
            }
        };
        /**
         * `$.current` fires one shot; returns it. Height, fall, colour, size, homing and damage depend on the kind of the shooter.
         * Without the last argument the shot flies farther. A ninth argument of some callers is ignored.
         */
        // BUG OF THE ORIGINAL: 16 calls pass the kind of the shooter as an eighth argument, as `createThing` has it, and only then the one
        // that is meant here. Effect: None in the game: the kind is never 0, so it counts as true like the argument that was meant. Not
        // repaired: nothing would change.
        $.shootShot = function shootShot(x: number, y: number, rotation: number, velocityX: number, velocityY: number, unused: number, kind: number, fallsNormally: boolean | number): Thing {
            let shot = $.createThing(x, y, rotation, velocityX, velocityY, unused, kind, $.current?.kind);
            if ($.current?.slowTimer > 0) {
                safe(shot).velocityX *= 0.5;
                safe(shot).velocityY *= 0.5;
            }
            if ($.current?.kind == Kind.Peep) {
                $.setTint(shot, 0.6, 1.2, 0.2, 50, 60, 0);
            }
            safe(shot).ignoresWalls = false;
            if (!fallsNormally) {
                safe(shot).fallSpeed = -3;
                safe(shot).fallAcceleration = 0.1;
            }
            if ($.aux3) {
                safe(shot).fallSpeed -= 1;
                safe(shot).velocityX *= 1.2;
                safe(shot).velocityY *= 1.2;
                safe(shot).velocityX += $.current?.velocityX * 0.4;
                safe(shot).velocityY += $.current?.velocityY * 0.4;
            }
            if ($.current?.kind == Kind.Gemini) {
                safe(shot).fallSpeed += 3;
                safe(shot).heightOffset -= 15;
                safe(shot).velocityX *= 1.2;
                safe(shot).velocityY *= 1.2;
            } else if ($.current?.kind == Kind.Gurdy) {
                safe(shot).fallAcceleration *= 0.4;
            } else if ($.current?.kind == Kind.StoneGrimace) {
                safe(shot).fallSpeed -= 3;
                safe(shot).heightOffset = -10;
                safe(shot).ignoresWalls = true;
                safe(shot).heightCheckDelay = 15;
            }
            if ($.current?.kind == Kind.Fred) {
                safe(shot).heightOffset += 15;
            }
            if ($.current?.isChampion || $.current?.kind == Kind.Fred || $.current?.kind == Kind.Membrain || $.current?.kind == Kind.Dople || $.current?.kind == Kind.MonstroII || $.current?.kind == Kind.BlastocystMedium || $.current?.kind == Kind.BlastocystSmall || $.current?.kind == Kind.Satan) {
                safe(shot).dealsFullHeart = true;
                safe(shot?.sprite)._xscale = safe(shot?.sprite)._yscale = 140;
            }
            if ($.current?.kind == Kind.StoneGrimace || $.current?.kind == Kind.Baby || $.current?.kind == Kind.Host) {
                safe(shot).fallAcceleration -= 0.05;
                safe(shot).velocityX *= 1.07;
                safe(shot).velocityY *= 1.07;
            }
            if ($.current?.kind == Kind.Membrain) {
                safe(shot).heightOffset += 15;
                safe(shot).fallSpeed -= 0.2;
            }
            if ($.current?.kind == Kind.Satan) {
                safe(shot).fallAcceleration -= 0.07;
            }
            if ($.current?.kind == Kind.War) {
                safe(shot).heightOffset -= 45;
                safe(shot).fallSpeed += 7;
            }
            return shot;
        };
        /**
         * `$.current` fires in the way of its kind: one shot, a fan of two to five, or a wide spread. pattern: true adds two at the
         * sides, 2 a fan of four, 23 the wide spread.
         */
        $.shootPattern = function shootPattern(x: number, y: number, velocityX: number, velocityY: number, pattern: boolean | number): void {
            if (pattern == 2) {
                if (pattern) {
                    $.shootShot(x, y, 0, velocityX * 0.9 - velocityY * 0.1, velocityY * 0.9 + velocityX * 0.1, 0, Kind.EnemyShot);
                    $.shootShot(x, y, 0, velocityX * 0.9 + velocityY * 0.1, velocityY * 0.9 - velocityX * 0.1, 0, Kind.EnemyShot);
                    $.shootShot(x, y, 0, velocityX * 0.7 - velocityY * 0.3, velocityY * 0.7 + velocityX * 0.3, 0, Kind.EnemyShot);
                    $.shootShot(x, y, 0, velocityX * 0.7 + velocityY * 0.3, velocityY * 0.7 - velocityX * 0.3, 0, Kind.EnemyShot);
                }
            } else {
                $.other = $.shootShot(x, y, 0, velocityX, velocityY, 0, Kind.EnemyShot);
                if (pattern) {
                    $.shootShot(x, y, 0, velocityX * 0.8 - velocityY * 0.2, velocityY * 0.8 + velocityX * 0.2, 0, Kind.EnemyShot);
                    $.shootShot(x, y, 0, velocityX * 0.8 + velocityY * 0.2, velocityY * 0.8 - velocityX * 0.2, 0, Kind.EnemyShot);
                }
                if ($.current?.kind == Kind.Gurdy || $.current?.kind == Kind.Lump || $.current?.kind == Kind.Host && $.current?.variant == 2 || $.current?.kind == Kind.Satan) {
                    $.shootShot(x, y, 0, velocityX * 0.68 - velocityY * 0.42, velocityY * 0.58 + velocityX * 0.42, 0, Kind.EnemyShot);
                    $.shootShot(x, y, 0, velocityX * 0.68 + velocityY * 0.42, velocityY * 0.58 - velocityX * 0.42, 0, Kind.EnemyShot);
                    safe($.other).velocityX *= 0.85;
                    safe($.other).velocityY *= 0.9;
                }
            }
        };
        /**
         * Attack of an enemy that aims at the player: when its `fire` has run out, the player is in range and nothing is in between, it
         * starts the attack picture, the cooldown and a wind-up, at the end of the wind-up it shoots. The check runs every 7th frame
         * unless `checkNow` is set; the eternal kind 38 with variant 3 sprays a stream instead, there the parameters are reused as
         * scratch values.
         */
        $.updateAimedAttack = function updateAimedAttack(range: number, cooldown: number): void {
            if ($.current?.kind == Kind.Lump) {
                range += 60;
            } else if ($.current?.kind == Kind.StoneGrimace || $.current?.kind == Kind.Baby || $.current?.kind == Kind.Host) {
                range += 40;
            }
            if ($.current?.kind == Kind.Lump) {
                cooldown += 5;
            }
            if (($.roomFrame + $.current?.index) % 7 == 0) {
                if (!($.current?.fire > 0)) {
                    if ($.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, range)) {
                        if ($.isShotLineClear($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY)) {
                            if ($.current?.kind == Kind.StoneGrimace) {
                                $.current?.sprite?.gotoAndStop?.(2);
                            } else {
                                $.faceSideways($.vectorX);
                                if ($.current?.kind == Kind.Gemini) {
                                    $.current?.sprite?.gotoAndStop?.(8);
                                } else if ($.current?.kind == Kind.Famine) {
                                    $.current?.sprite?.gotoAndStop?.(9);
                                } else {
                                    $.current?.sprite?.gotoAndStop?.(5);
                                }
                            }
                            safe($.current).fire = cooldown;
                            safe($.current).shotWindupTimer = -7;
                            if ($.current?.kind == Kind.Host) {
                                safe($.current).shotWindupTimer = -25;
                                safe($.current).fire += 6;
                            }
                        }
                    }
                }
                if (!$.current?.isTimeAffected || !($.enemySlowTimer > 0) || $.roomFrame % 2 == 0) {
                    safe($.current).fire--;
                }
            }
            if (safe($.current).shotWindupTimer++ > 0 && ($.current?.kind != Kind.Gemini || $.current?.sprite?.sprite?._currentframe == 17) && ($.current?.kind != Kind.Lump || $.current?.sprite?.sprite?._currentframe == 33) && ($.current?.kind != Kind.Famine || $.current?.sprite?.sprite?._currentframe == 19)) {
                if ($.current?.kind == Kind.Famine || $.current?.kind == Kind.Gemini) {
                    $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000);
                } else {
                    $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                }
                $.faceSideways($.vectorX);
                safe($.current).shotWindupTimer = undefined;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                $.distance = -7 / $.distance;
                $.vectorX *= $.distance;
                $.vectorY *= $.distance;
                if ($.current?.kind == Kind.Famine) {
                    $.vectorX *= 1.3;
                    $.vectorY *= 1.3;
                }
                $.shootPattern($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY, $.current?.kind == Kind.Host || $.current?.kind == Kind.Famine);
            }
        };
        /**
         * Shoots an enemy shot in the walking direction when `fire` is over, then sets a new pause. Kind 19 only shoots with a free line
         * to the player.
         */
        $.shootWhileWalking = function shootWhileWalking(): void {
            if (!($.current?.fire > 0)) {
                $.tmp1 = $.current?.positionX;
                $.tmp2 = $.current?.positionY;
                $.distance = $.getVectorLength($.current?.velocityX, $.current?.velocityY);
                $.distance = -5 / $.distance;
                if ($.current?.kind == Kind.LarryJr) {
                    $.distance *= 1.5;
                }
                safe($.current).fire = 40 + random(20);
                let shot = $.createThing($.tmp1, $.tmp2, 0, -$.current?.velocityX * $.distance, -$.current?.velocityY * $.distance, 0, Kind.EnemyShot, $.current?.kind);
                safe(shot).fallAcceleration = 0.3;
                safe(shot).fallSpeed = -5;
            }
            safe($.current).fire--;
        };
        /**
         * Lets an enemy run from a point (the player if none is given): it looks for a random free cell that it can see and the threat
         * can not, and goes there; without a threat nearby it wanders. It plays a whimper when it starts to flee.
         */
        $.fleeAndHide = function fleeAndHide(threatX: number, threatY: number): void {
            let awayX, awayY;
            if (threatX == undefined) {
                threatX = $.player?.positionX;
                threatY = $.player?.positionY;
            }
            if (!($.current?.hideFailCount > 0)) {
                safe($.current).hideFailCount = 0;
            }
            safe($.current).hideFailCount = Math.min($.current?.hideFailCount, 20);
            $.startProfiling(8);
            if (($.current?.index + $.roomFrame) % 14 == 1) {
                $.tmp13 = $.isThinLineClear($.current?.positionX, $.current?.positionY, threatX, threatY);
                if ($.tmp13) {
                    $.reach = 250;
                    if (!($.lastVoiceFrame + 45 + random(100) > $.roomFrame) && random(4) == 0) {
                        $.lastVoiceFrame = $.roomFrame;
                        _root.playSound("Scared_Whimper_" + random(3) + ".mp", 100);
                    }
                } else {
                    $.reach = 170;
                }
                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, threatX, threatY, $.reach)) {
                    if (!($.current?.fleeTimer > 0)) {
                        safe($.current).aimX = safe($.current).aimY = undefined;
                    }
                    safe($.current).fleeTimer = 3;
                } else {
                    safe($.current).fleeTimer--;
                }
            }
            if (($.current?.index + $.roomFrame) % 30 == 0) {
                safe($.current).checkedCells = [];
            }
            if ($.current?.fleeTimer > 0) {
                if ($.current?.wasWandering) {
                    safe($.current).wasWandering = undefined;
                    safe($.current).aimX = undefined;
                }
                $.tmp0 = $.getDistanceWithin($.current?.positionX, $.current?.positionY, threatX, threatY, 500);
                if ($.current?.aimX == undefined || $.current?.hideFailCount > 20) {
                    if ($.tmp0 > 0) {
                        $.tmp1 = 1.5 / $.tmp0;
                        safe($.current).velocityX += $.vectorX * $.tmp1;
                        safe($.current).velocityY += $.vectorY * $.tmp1;
                        $.distance = 30 / $.tmp0;
                        awayX = $.vectorX * $.distance + $.current?.positionX;
                        awayY = $.vectorY * $.distance + $.current?.positionY;
                    } else {
                        awayX = $.current?.positionX;
                        awayY = $.current?.positionY;
                    }
                    for ($.i = 0; $.current?.aimX == undefined && $.i < 7 - $.current?.hideFailCount * 0.3; $.i++) {
                        $.tmp10 = 450 * Math.random() + 30;
                        if (random(2) == 0) {
                            if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                $.vectorY = 0;
                            } else {
                                $.vectorX = 0;
                            }
                        }
                        $.vectorX = awayX + $.getRandomVectorPart($.tmp10);
                        $.vectorY = awayY + $.getRandomVectorPart() * 0.5;
                        $.tmp1 = $.getTileAt($.vectorX, $.vectorY);
                        if ($.current?.checkedCells?.[$.tmp1]) {
                            $.i -= 0.7;
                        } else {
                            $.getTilePosition($.tmp1);
                            safe($.current?.checkedCells)[$.tmp1] = true;
                            if (!$.blocksWalker($.vectorX, $.vectorY)) {
                                if ($.isThinLineClear($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY)) {
                                    $.tmp13 = !$.isThinLineClear(threatX, threatY, $.vectorX, $.vectorY);
                                    if ($.tmp13 || !($.current?.hideFailCount < 20)) {
                                        $.tmp7 = $.vectorX;
                                        $.tmp8 = $.vectorY;
                                        if ($.getDistanceWithin(threatX, threatY, $.current?.aimX, $.current?.aimY, 100 + $.tmp0 + $.tmp10 / 3 + $.current?.hideFailCount - $.current?.rejectedSpotCount * 10)) {
                                            safe($.current).rejectedSpotCount++;
                                        } else {
                                            safe($.current).aimX = $.tmp7;
                                            safe($.current).aimY = $.tmp8;
                                            $.i = 100;
                                            if ($.tmp13) {
                                                safe($.current).hideFailCount /= 2;
                                            }
                                        }
                                    } else {
                                        safe($.current).hideFailCount += 0.35;
                                    }
                                }
                            }
                        }
                    }
                }
                if ($.current?.aimX != undefined) {
                    if (($.current?.index + $.roomFrame) % 10 == 1) {
                        $.tmp13 = $.getDistanceWithin(threatX, threatY, $.current?.aimX, $.current?.aimY, 200);
                        if (either(either($.isThinLineClear(threatX, threatY, $.current?.aimX, $.current?.aimY) && $.current?.hideFailCount < 20 || $.tmp13, Math.abs($.vectorX) < 20), Math.abs($.vectorY) < 20)) {
                            safe($.current).aimX = safe($.current).aimY = undefined;
                        }
                    }
                    $.walkTo($.current, $.current?.aimX, $.current?.aimY, 1.3);
                }
            } else {
                safe($.current).hideFailCount *= 0.9;
                safe($.current).wasWandering = true;
                safe($.current).rejectedSpotCount = 0;
                $.wander();
                safe($.current).velocityX *= 0.9;
                safe($.current).velocityY *= 0.9;
            }
            $.stopProfiling(8);
        };
        /**
         * Returns true if the cell at this point is a burning tile or spikes and nearer than $.reach; leaves the position of the hazard
         * in tmp4 and tmp5, its distance in tmp6 and whether it is spikes in tmp7. Also turns kind 29 into kind 54 with 20 more hp at a
         * fire and ends kind 27. The first parameter becomes the cell.
         */
        $.checkHazardAt = function checkHazardAt(pointX: number, pointY: number): boolean | undefined {
            if ($.current?.kind != Kind.FlamingHopper) {
                pointX = $.getTileAt(pointX, pointY);
                $.tmp3 = $.tileValues?.[pointX] == 0.99 && !$.current?.isFlying && !$.current?.hasFlyMovement;
                if ($.tileValues?.[pointX] > 1 && $.tileValues?.[pointX] < 2 || $.tmp3) {
                    let tile = this["de" + pointX as `de${number}`];
                    if (tile?.fire || $.tmp3) {
                        $.hazardKind = $.tmp3;
                        if ($.current?.kind == Kind.Host) {
                            safe($.current).isEnding = true;
                        }
                        $.getTilePosition(pointX);
                        $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY, $.reach);
                        if ($.tmp3) {
                            $.distance += 20;
                        }
                        if ($.current?.kind == Kind.Hopper && tile?.fire) {
                            safe($.current).kind = Kind.FlamingHopper;
                            $.attachPicture($.current, 54);
                            safe($.current).hp += 20;
                        }
                        if ($.distance < $.reach) {
                            if (!$.tmp3 && !($.current?.lastFireHissFrame + 10 > $.roomFrame)) {
                                safe($.current).lastFireHissFrame = $.roomFrame;
                                _root.playSound("Firedeath_hiss.wav", Math.min(100, 50 + $.current?.hp * 5));
                            }
                            $.reach = $.distance;
                            $.tmp4 = $.vectorX;
                            $.tmp5 = $.vectorY;
                            $.tmp6 = $.distance;
                            $.tmp7 = $.tmp3;
                            return true;
                        }
                    }
                }
            }
        };
        /**
         * Looks at four points around the thing and returns true if fire, spikes, a creep pool (only the player) or a fire of kind 33
         * (only enemies on the ground) hurts it. Fire also pushes it away; with black blood or $.puddlesSlowPlayer creep only slows the
         * player down.
         */
        $.checkHazards = function checkHazards(thing: Thing): boolean | undefined {
            $.third = 0;
            $.reach = 38;
            let loc2 = 20;
            $.hazardKind = true;
            let probeOffset = !!(either(either(either($.checkHazardAt(thing?.positionX + loc2, thing?.positionY + loc2), $.checkHazardAt(thing?.positionX - loc2, thing?.positionY + loc2)), $.checkHazardAt(thing?.positionX + loc2, thing?.positionY - loc2)), $.checkHazardAt(thing?.positionX - loc2, thing?.positionY - loc2)));
            if (probeOffset) {
                if (!$.tmp7) {
                    $.vectorX = $.tmp4;
                    $.vectorY = $.tmp5;
                    $.distance = $.tmp6;
                    $.distance = 4 / $.distance;
                    safe(thing).velocityX += $.vectorX * $.distance;
                    safe(thing).velocityY += $.vectorY * $.distance;
                }
            }
            if ($.hasCreatedEffect) {
                if (eq(thing, $.player) && !thing?.isFlying) {
                    if ($.touchesCreep(thing?.positionX, thing?.positionY)) {
                        if ($.blackBloodMode == 2) {
                            if (eq(thing, $.player)) {
                                safe(thing).velocityX *= 0.5;
                                safe(thing).velocityY *= 0.5;
                            }
                        } else {
                            probeOffset = true;
                            $.hazardKind = 2;
                        }
                    }
                }
            }
            if ($.harmfulPuddle && !thing?.isFlying && !thing?.hasFlyMovement) {
                if (!eq(thing, $.player)) {
                    if ($.harmfulPuddle?.hitTest?.(thing?.positionX, thing?.positionY, true)) {
                        probeOffset = true;
                    }
                }
            }
            return probeOffset;
        };
        /**
         * Remembers a free cell near an explosion once: in `cellsBetweenPits` if there are pits on two opposite sides, otherwise in
         * `otherBlastedCells`.
         */
        $.markCellBetweenPits = function markCellBetweenPits(cell: number): void {
            if ($.tileValues?.[cell] < 0.99) {
                let isNew = true;
                for ($.i of keys($.cellsBetweenPits)) {
                    isNew = isNew && !eq(cell, $.cellsBetweenPits?.[$.i]);
                }
                for ($.i of keys($.otherBlastedCells)) {
                    isNew = isNew && !eq(cell, $.otherBlastedCells?.[$.i]);
                }
                if (isNew) {
                    $.aux1 = [$.tileValues?.[cell + 1] == 3, $.tileValues?.[cell + $.gridColumns] == 3, $.tileValues?.[cell - 1] == 3, $.tileValues?.[cell - $.gridColumns] == 3];
                    if ($.aux1?.[0] && $.aux1?.[2] || $.aux1?.[1] && $.aux1?.[3]) {
                        $.cellsBetweenPits?.push?.(cell);
                    } else {
                        $.otherBlastedCells?.push?.(cell);
                    }
                }
            }
        };
        /** Draws frame 67 of the tiles on all cells of `cellsBetweenPits`. The level grid does not change. */
        $.drawCellsBetweenPits = function drawCellsBetweenPits(): void {
            $.tmp1 = false;
            for ($.i of keys($.cellsBetweenPits)) {
                $.tmp1 = $.cellsBetweenPits?.[$.i];
                $.getTilePosition($.tmp1);
                $.tileClip?.gotoAndStop?.(67);
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.translate?.($.vectorX, $.vectorY);
                $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                $.rockBitmap?.draw?.($.tileClip, $.drawMatrix);
            }
        };
        /**
         * Flood fill over the free cells from the thing to a cell, with additional blocked cells. Returns the number of steps as a
         * negative number, or false without a way. Nobody calls it.
         */
        $.measurePath = function measurePath(thing: Thing, targetCell: number, blockedCells: number[]): boolean | number {
            $.aux1 = $.getTileAt(thing?.positionX, thing?.positionY);
            safe(thing).pathGrid = $.tileValues?.slice?.(0, -1);
            $.j = 0;
            for ($.j of keys(blockedCells)) {
                safe(thing?.pathGrid)[blockedCells?.[$.j]] = 1;
            }
            safe(thing?.pathGrid)[targetCell] = 0;
            $.frontier = [];
            $.nextFrontier = [];
            for ($.j = -1; $.j > -100 && !(thing?.pathGrid?.[targetCell] < 0); $.j--) {
                if ($.j == -1) {
                    $.visitPathTile($.aux1, -1);
                } else {
                    for ($.i of keys($.frontier)) {
                        $.aux1 = thing?.pathGrid?.[$.frontier?.[$.i]];
                        if ($.aux1 < $.j) {
                            $.nextFrontier?.push?.($.frontier?.[$.i]);
                        } else {
                            $.getTilePosition($.frontier?.[$.i]);
                            $.visitPathTile($.getTileAt($.vectorX, $.vectorY + $.tileSize), $.aux1);
                            $.visitPathTile($.getTileAt($.vectorX + $.tileSize, $.vectorY), $.aux1);
                            $.visitPathTile($.getTileAt($.vectorX - $.tileSize, $.vectorY), $.aux1);
                            $.visitPathTile($.getTileAt($.vectorX, $.vectorY - $.tileSize), $.aux1);
                        }
                    }
                }
                safe($.nextFrontier)[$.nextFrontier?.length] = 0;
                $.frontier = $.nextFrontier?.slice?.(0, -1);
                $.nextFrontier = [];
            }
            if ($.j < -99) {
                safe(thing).pathGrid = 0;
                return false;
            } else {
                return $.j;
            }
        };
        /**
         * Removes a web or a rock from the room for good and draws its remains. Rubble falls in the push direction and fills a pit
         * there, a tinted rock gives its reward.
         */
        $.destroyCell = function destroyCell(cell: number): void {
            _root.roomBlownTiles?.[_root.currentRoom]?.push?.(cell, $.tmp5, $.tmp6);
            $.spawnGibs($.vectorX, $.vectorY);
            $.rockBitmap?.fillRect?.(new flash.geom.Rectangle(($.vectorX - $.halfTileSize - 2) * $.bitmapScale, ($.vectorY - $.halfTileSize - 2) * $.bitmapScale, ($.tileSize + 4) * $.bitmapScale, ($.tileSize + 4) * $.bitmapScale), 0);
            if ($.tileValues?.[cell] == 1) {
                safe(_root.saveFile?.data).rocks++;
                if (_root.saveFile?.data?.rocks > 49) {
                    safe(_root.unlocks)[Unlock.SmallRock] = true;
                }
                if (_root.floorNumber < 7 || _root.floorNumber == 9) {
                    _root.playSound("Rock_crumble " + random(3) + ".wav", 100);
                    $.tileClip?.gotoAndStop?.(60 + random(5));
                } else {
                    _root.playSound("Meaty_Deaths_" + random(6) + ".mp", 100);
                    $.tileClip?.gotoAndStop?.(85 + random(5));
                }
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.translate?.($.vectorX, $.vectorY);
                $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                $.rockBitmap?.draw?.($.tileClip, $.drawMatrix);
                if (Math.abs($.tmp5) > Math.abs($.tmp6)) {
                    $.tmp6 = 0;
                    if ($.tmp5 > 0) {
                        $.tmp5 = $.tileSize;
                    } else {
                        $.tmp5 = -$.tileSize;
                    }
                } else {
                    $.tmp5 = 0;
                    if ($.tmp6 > 0) {
                        $.tmp6 = $.tileSize;
                    } else {
                        $.tmp6 = -$.tileSize;
                    }
                }
                $.tmp1 = $.getTileAt($.vectorX + $.tmp5, $.vectorY + $.tmp6);
                if ($.tileValues?.[$.tmp1] == 3) {
                    _root.roomBlownTiles?.[_root.currentRoom]?.push?.($.tmp1);
                    safe($.tileValues)[$.tmp1] = 0;
                    $.getTilePosition($.tmp1);
                    $.tileClip?.gotoAndStop?.(66);
                    $.drawMatrix = new flash.geom.Matrix();
                    $.drawMatrix?.translate?.($.vectorX, $.vectorY);
                    $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                    $.rockBitmap?.draw?.($.tileClip, $.drawMatrix);
                }
                if (eq(_root.tintedRocks?.[_root.currentRoom], cell)) {
                    safe($.tileValues)[cell] = 0;
                    $.getTilePosition(cell);
                    $.chestX = $.vectorX;
                    $.chestY = $.vectorY;
                    $.openingContainer = 2;
                    safe(_root.tintedRocks)[_root.currentRoom] = -100;
                }
            }
            safe($.tileValues)[cell] = 0;
        };
        /**
         * What happens when the handled thing bursts. A bomb or a stomp (kinds 4, 45, 84, 101) destroys cells, hurts and pushes things,
         * breaks machines and leaves a crater; every other thing only leaves gibs and a death sound. The eternal kind 24 also shoots
         * four shots.
         */
        $.burstThing = function burstThing(): void {
            if ($.current?.kind == Kind.Bomb || $.current?.kind == Kind.Mom || $.current?.kind == Kind.Satan && !$.current?.isEnding) {
                if (!$.current?.hasPlayedEndSound) {
                    safe($.current).hasPlayedEndSound = true;
                    _root.playSound("boss1_explosions" + random(3) + ".wav", 100);
                }
                if ($.current?.poisonType) {
                    $.other = $.createEffect("bloo", $.current?.positionX, $.current?.positionY);
                    safe($.other)._xscale *= 3;
                    safe($.other)._yscale = $.other?._xscale;
                    $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() + 0.8);
                    if ($.current?.poisonType == 4) {
                    } else if ($.blackBloodMode != 2) {
                        $.setTint($.other, 0, 2, 0, 0, 40, 0);
                    } else {
                        $.setTint($.other, 0, 0, 0, 0, 0, 0);
                    }
                } else {
                    _root.roomCraters?.[_root.currentRoom]?.push?.([$.current?.positionX, $.current?.positionY]);
                }
                $.tmp4 = 60;
                if ($.current?.damage > 25 && $.current?.kind != Kind.Mom) {
                    $.tmp4 = 90;
                }
                if (!($.current?.damage < 45) && $.current?.kind != Kind.Mom) {
                    $.tmp4 = 105;
                }
                $.tmp11 = [];
                for ($.j = 0; $.j < 150; $.j++) {
                    let blastDistance = Math.random() * $.tmp4;
                    $.tmp5 = $.getRandomVectorPart(blastDistance);
                    $.tmp6 = $.getRandomVectorPart();
                    $.tmp1 = $.current?.positionX + $.tmp5;
                    $.tmp2 = $.current?.positionY + $.tmp6;
                    $.aux2 = $.getTileAt($.tmp1, $.tmp2);
                    if (!($.tileValues?.[$.aux2] < 1.9) && $.tmp4 < 90) {
                        $.tmp4 = 90;
                    }
                    $.getTilePosition($.aux2);
                    if (!$.tmp11?.[$.aux2]) {
                        safe($.tmp11)[$.aux2] = true;
                        if ($.tileValues?.[$.aux2] > 0.9) {
                            if ($.isWallFreeLine($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY)) {
                                if ($.tileValues?.[$.aux2] == 1 || $.tileValues?.[$.aux2] == 1.85) {
                                    $.destroyCell($.aux2, $.tmp5, $.tmp6);
                                } else {
                                    $.damageTile($.aux2, 10);
                                }
                                if (blastDistance < 40) {
                                    $.markCellBetweenPits($.aux2);
                                }
                            }
                        }
                    }
                }
                for ($.j of keys($.things)) {
                    $.other = $.things?.[$.j];
                    $.reach = 85 + $.radii?.[Math.round($.other?.kind)];
                    $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, $.reach);
                    if ($.distance < $.reach && !$.other?.isEnding && ($.current?.kind == Kind.Bomb || $.current?.kind == Kind.Mom && !eq($.other, $.player) || $.other?.kind == Kind.Rubble) && $.other?.isTangible && !$.other?.isProjectile) {
                        $.tmp1 = false;
                        if ($.other?.kind == Kind.Pickup && $.other?.sprite?._currentframe == 8 && $.openingContainer == undefined) {
                            if ($.other?.subtype == 1) {
                                $.other?.sprite?.sprite?.gotoAndStop?.(34);
                            } else if ($.other?.subtype > 1) {
                                $.other?.sprite?.sprite?.gotoAndStop?.(39);
                                safe($.other).isEnding = true;
                                _root.beggarKilled = true;
                            } else {
                                $.other?.sprite?.sprite?.gotoAndStop?.(30);
                            }
                            safe($.other).isInUse = false;
                            safe($.other).isBroken = true;
                            $.openingContainer = $.other;
                            $.tmp1 = true;
                        }
                        if ($.other?.kind != Kind.Pickup || $.roomFrame - $.other?.frame > 30 || $.tmp1) {
                            $.distance = Math.min($.reach - $.distance, 15) / $.distance;
                            $.tmp1 = $.other?.kind == Kind.Rubble || $.other?.kind == Kind.Gib || $.other?.kind == Kind.Mom;
                            $.tmp2 = true;
                            if (!$.tmp1) {
                                $.tmp2 = $.isWallFreeLine($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY);
                            }
                            if ($.tmp2) {
                                if ($.distance > 0) {
                                    if ($.tmp1 || $.other?.kind > 61) {
                                        $.distance *= 0.015;
                                    }
                                    if ($.other?.kind == Kind.Fred) {
                                        $.distance = 0;
                                    }
                                    safe($.other).velocityX *= 0.5;
                                    safe($.other).velocityY *= 0.5;
                                    safe($.other).velocityX -= $.vectorX * $.distance;
                                    safe($.other).velocityY -= $.vectorY * $.distance;
                                }
                                // BUG OF THE ORIGINAL: Mom is missing among those who are safe from their own stomps. Effect: If Mom's foot
                                // comes down near one of her open doors, it takes half of her health.
                                if (($.other?.kind == Kind.Sloth || $.other?.kind == Kind.Fred || $.other?.kind == Kind.Pestilence || $.other?.kind == Kind.MomsHeart || $.other?.kind == Kind.HeadlessHorseman || $.other?.kind == Kind.HorsemanHead) && $.current?.keepsFrameOnDeath || (settings.questionableFixes ? ($.other?.kind == Kind.Pride && $.current?.subtype == 3 || $.other?.kind == Kind.Mom && $.current?.kind == Kind.Mom) : $.other?.kind == Kind.Pride && $.current?.subtype == 3)) {
                                } else if ($.other?.kind == Kind.Wrath) {
                                    if ($.current?.isWrathBomb) {
                                        $.hurtThing($.other, 10);
                                    } else {
                                        $.hurtThing($.other, 100);
                                    }
                                } else {
                                    if ($.other?.kind == Kind.Chub) {
                                        $.hurtThing($.other, 18);
                                    } else if ($.current?.damage > 0) {
                                        $.hurtThing($.other, 50 + $.current?.damage);
                                    } else {
                                        $.hurtThing($.other, 40);
                                    }
                                    if ($.current?.poisonDuration) {
                                        safe($.other).poisonTimer = 300;
                                        safe($.other).poisonDamage = 7;
                                    }
                                }
                                if (eq($.other, $.player)) {
                                    $.hurtPlayer(1, 4);
                                }
                            }
                        }
                    }
                    $.other = undefined;
                }
                if ($.current?.kind != Kind.Mom && $.current?.kind != Kind.Satan) {
                    if ($.blackBloodMode == 2) {
                        for ($.j = 0; $.j < 5; $.j++) {
                            const arg1 = Math.random() + 1;
                            const arg2 = $.current?.positionY + $.getRandomVectorPart(random(10));
                            $.drawStain($.current?.positionX + $.getRandomVectorPart(), arg2, 1 + random(10), arg1);
                        }
                    } else {
                        if (!$.current?.poisonType) {
                            $.drawMatrix = new flash.geom.Matrix();
                            if ($.tmp4 > 100) {
                                $.drawMatrix?.scale?.(1.5, 1.5);
                            }
                            $.drawMatrix?.translate?.($.current?.positionX, $.current?.positionY);
                            $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                            $.stainBitmap?.draw?.($.craterClip, $.drawMatrix);
                        }
                        if ($.current?.poisonDuration) {
                            $.spawnGibs();
                            for ($.j = 0; $.j < 20; $.j++) {
                                $.tmp1 = $.j * 3;
                                const arg3 = Math.random() * 0.5 + 1.2 - $.j / 20;
                                const arg4 = $.current?.positionY + $.getRandomVectorPart($.tmp1);
                                $.drawStain($.current?.positionX + $.getRandomVectorPart($.tmp1), arg4, 31 + random(10), arg3);
                            }
                        }
                    }
                }
            }
            $.deathSize = 0;
            if ($.current?.kind != Kind.Fly && $.current?.kind != Kind.Pooter && $.current?.kind != Kind.Pickup && $.current?.kind != Kind.AttackFly && $.current?.kind != Kind.Mom && $.current?.kind != Kind.Moter && $.current?.kind != Kind.GasCloud) {
                $.spawnGibs();
            }
            if ($.current?.freezeTimer > 0) {
                _root.playSound("Rock_crumble " + random(3) + ".wav", 100);
            } else if ($.current?.kind == Kind.Baby || $.current?.kind == Kind.Fred || $.current?.kind == Kind.Embryo) {
                _root.playSound("goodeath" + random(3) + ".wav", 180);
            } else {
                switch ($.deathSize) {
                    case 0:
                        if (!$.current?.hasFlyMovement) {
                            break;
                        }
                    case 1:
                        _root.playSound("Death_Burst_Small_" + random(3) + ".mp", 100);
                        break;
                    case 2:
                    case 3:
                        if ($.current?.isEarlyBurst || !$.current?.isBoss) {
                            _root.playSound("Death_Burst_Large_" + random(2) + ".mp", 100);
                        } else {
                            _root.playSound("Rocket_Blast_Death_1.wav");
                        }
                }
            }
        };
        /**
         * Creates about four flies (kinds 13, 14, 18) around the handled thing, fewer if many enemies are alive, more for kind 67 and
         * for eternal ones, which get 14.1 and 18. Leaves 8 in tmp1.
         */
        $.releaseFlies = function releaseFlies(): void {
            $.tmp1 = [13, 13, 13, 13, 13, 13, 13, 14, 18, 18, 18];
            for ($.i = 0; $.i < 4 / (1 + $.lastEnemyCount * 0.2); $.i++) {
                $.tmp0 = Math.random() * 6;
                const arg1 = $.tmp1?.[random($.tmp1?.length)];
                const arg2 = $.current?.positionY + $.getRandomVectorPart($.tmp0);
                $.createThing($.current?.positionX + $.getRandomVectorPart($.tmp0), arg2, 0, 0, 0, 0, arg1);
                if ($.current?.kind == Kind.DukeOfFlies) {
                    $.i -= 0.5;
                }
            }
            $.tmp1 = 8;
        };
        /**
         * Throws gibs (kind 8) from the handled thing or from the given point and sets `deathSize` for the death sound. For the kinds 4,
         * 45 and 84 there are none without a point and pieces of kind 7 with one. Kind 25 and 55 also put a bomb into
         * `pendingExplosions`. Fewer gibs if many have been made lately.
         */
        $.spawnGibs = function spawnGibs(gibX: number, gibY: number): void {
            $.deathSize = 1;
            $.tmp10 = 0;
            $.tmp1 = 10;
            if ($.current?.kind == Kind.BoomFly && !$.current?.doesNotExplode || $.current?.kind == Kind.Leech && $.current?.variant == 2) {
                $.pendingExplosions?.push?.([$.current?.positionX, $.current?.positionY]);
            }
            if ($.current?.kind == Kind.Bomb || $.current?.kind == Kind.Mom || $.current?.kind == Kind.Satan) {
                $.tmp2 = 7;
                $.tmp1 = -1;
            } else {
                $.tmp2 = 8;
            }
            if (gibX > 0 && gibY > 0) {
                $.tmp1 = 5;
            }
            if (!(gibX > 0) || !(gibY > 0)) {
                gibX = $.current?.positionX;
                gibY = $.current?.positionY;
            }
            $.tmp1 /= 1 + $.gibLoad * 0.1;
            for ($.i = 0; $.i < $.tmp1; $.i++) {
                $.gibLoad++;
                $.tmp10 = Math.random() * 4;
                $.tmp11 = !!($.current?.kind == Kind.Monstro || $.current?.kind == Kind.MonstroII || $.current?.kind == Kind.Gurdy || $.current?.kind == Kind.Chub || $.current?.kind == Kind.Gluttony || !($.current?.kind < 62) && !$.current?.isScythe && $.current?.kind != Kind.FistulaSmall && $.current?.kind != Kind.Fistula && $.current?.kind != Kind.Embryo && $.current?.kind != Kind.Blastocyst || $.current?.kind == Kind.Membrain || $.current?.isChampion || $.current?.miniBossLevel);
                if ($.tmp11) {
                    $.tmp10 *= 1.7;
                    $.deathSize = 2;
                }
                if ($.current?.kind == Kind.Gurdy || $.current?.kind == Kind.LarryJr || $.current?.kind == Kind.Fistula || $.current?.kind == Kind.Blastocyst) {
                    $.deathSize = 3;
                    $.tmp10 *= 1.3;
                }
                const arg1 = $.tmp2;
                const arg2 = $.getRandomVectorPart($.tmp10) * 0.5;
                let gib = $.createThing(gibX, gibY, 0, $.getRandomVectorPart($.tmp10), arg2, 0, arg1);
                if ($.tmp11 || $.current?.kind == Kind.LarryJr) {
                    safe(gib).velocityY *= 1.4;
                    safe(gib?.sprite)._xscale = safe(gib?.sprite)._yscale = 100 + random(70);
                } else if ($.current?.kind == Kind.Gurdy || $.current?.kind == Kind.Fistula || $.current?.kind == Kind.Blastocyst) {
                    safe(gib?.sprite)._xscale = safe(gib?.sprite)._yscale = 140 + random(80);
                }
                if ($.current?.freezeTimer > 0) {
                    $.setTint(gib, 0.18, 0.22, 0.22, 60, 60, 60);
                } else if ($.current?.poisonTimer > 0 || $.current?.splatColor == 30) {
                    $.setTint(gib, 0.2, 1, 0.2, 0, 70, 17);
                    safe(gib).splatColor = 30;
                } else if ($.current?.championColor) {
                    $.tmp1 = $.current?.championColor;
                    $.setTint(gib, $.championColors?.[$.tmp1]?.[0], $.championColors?.[$.tmp1]?.[1], $.championColors?.[$.tmp1]?.[2], 0, 0, 0);
                }
            }
        };
        /**
         * Creates a bomb that explodes at once and returns it. Type 6 is huge (damage 60, double size), 4 is a rocket (damage 30), 5
         * only sets `mager` on the handled thing, any other true value is a poison burst, none is a normal explosion.
         */
        $.spawnExplosion = function spawnExplosion(blastX: number, blastY: number, blastType: boolean | number, poisonType: number): Thing {
            let bomb = $.createThing(blastX, blastY, 0, 0, 0, 0, Kind.Bomb);
            safe(bomb).poisonType = poisonType;
            safe(bomb).isEnding = true;
            if (blastType == 5) {
                safe($.current).mager = true;
            } else if (blastType == 4) {
                safe(bomb).damage = 30;
                safe(bomb)._xscale = safe(bomb)._yscale = 113;
                bomb?.sprite?.gotoAndStop?.(2);
            } else if (blastType) {
                safe(bomb).keepsFrameOnDeath = true;
                if (poisonType == 4) {
                    bomb?.sprite?.gotoAndStop?.(6);
                } else {
                    bomb?.sprite?.gotoAndStop?.(5);
                }
                if ($.blackBloodMode == 2) {
                    $.setTint(bomb, 0, 0, 0, 0, 0, 0);
                }
            } else {
                bomb?.sprite?.gotoAndStop?.(2);
            }
            return bomb;
        };
        /**
         * The handled thing puts down a bomb and gets it back. Without a parameter it costs one of the bombs, with a pause of 30 frames,
         * and returns false without bombs. With one it is free, any but 2 is a big one, and 4 is the decoy.
         */
        $.placeBomb = function placeBomb(specialType: boolean | number): Thing | false | undefined {
            if (!($.roomFrame - $.lastBombFrame < 30) || specialType) {
                if (specialType) {
                } else if (_root.bombs > 0) {
                    _root.bombs--;
                } else {
                    return false;
                }
                $.lastBombFrame = $.roomFrame;
                _root.playSound("Fetus_Land_" + random(2) + ".wav", 100);
                $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.Bomb);
                safe($.other).damage = 10;
                if (specialType && specialType != 2 || $.itemCounts?.[Item.MrMega]) {
                    safe($.other).damage += 50;
                    safe($.other)._xscale = safe($.other)._yscale = 123;
                    safe($.other).subtype = 4;
                    if ($.itemCounts?.[Item.MrMega]) {
                        safe($.other).subtype = 5;
                    }
                }
                safe(_root.saveFile?.data).bomb++;
                return $.other;
            }
        };
        /**
         * Damages a destructible tile (tileValues between 1 and 1.8) by one stage or more and returns true if it did. A destroyed tile
         * may drop something, a golden one pays out and resists two of three hits, breakblock2 grows back after 120 frames,
         * `isExplosive` explodes. Returns nothing if a golden tile resists.
         */
        $.damageTile = function damageTile(cell: Index, damage: number): boolean | undefined {
            if ($.tileValues?.[cell] > 1 && $.tileValues?.[cell] < 1.8) {
                $.other = this["de" + cell as `de${number}`];
                safe($.tileValues)[cell] -= 0.13;
                if ($.other?._currentframe == 6) {
                    $.other?.gotoAndStop?.(2);
                } else {
                    $.other?.nextFrame?.();
                }
                if (damage && $.tileValues?.[cell] > 1) {
                    safe($.tileValues)[cell] -= 0.13;
                    $.other?.nextFrame?.();
                }
                if (random(3) == 0 || damage > 5) {
                    safe($.tileValues)[cell] -= 0.13;
                    $.other?.nextFrame?.();
                }
                if ($.other?.name == "breakblock" && random(3) == 0 || damage > 7) {
                    safe($.tileValues)[cell] -= 0.13;
                    $.other?.nextFrame?.();
                }
                if (!($.tileValues?.[cell] > 1)) {
                    switch ($.other?.name) {
                        case "locktile":
                            $.other?.gotoAndStop?.(2);
                            break;
                        case "breakblock":
                            if (!$.other?.isMadeByEnemy) {
                                safe(_root.saveFile?.data).shits++;
                                if (_root.saveFile?.data?.shits > 50) {
                                    safe(_root.unlocks)[Unlock.Bean] = true;
                                }
                            }
                            _root.playSound("plop.wav", 100);
                            $.other?.gotoAndStop?.(5);
                            break;
                        case "fireblock":
                            _root.playSound("steam_halfsec.wav", 85);
                            $.other?.gotoAndStop?.(5);
                    }
                    if (Math.random() < 0.1 && either(!$.other?.isMadeByEnemy, random(5) == 0) && !$.other?.isExplosive && !damage) {
                        if (Math.random() < 0.25 || $.other?.isMadeByEnemy) {
                            $.tmp0 = 5;
                        } else {
                            $.tmp0 = 5.02;
                        }
                        $.createThing($.other?._x, $.other?._y, 0, 0, 0, 0, $.tmp0);
                    }
                    safe($.tileValues)[cell] = 0.9;
                    safe($.solidTiles)[cell] = 0;
                    if ($.other?.isExplosive) {
                        $.pendingExplosions?.push?.([$.other?._x, $.other?._y]);
                    }
                }
                safe(_root.roomBlockFrames?.[_root.currentRoom])[$.other?.blockIndex] = $.other?._currentframe;
                return true;
            } else {
                return false;
            }
        };
        /** Ends the room: saves its state, remembers it as the last room, hides the map and the hud and stops the frame function. */
        $.leaveRoom = function leaveRoom(): void {
            _root.encodeTextSave();
            _root.previousRoom = _root.currentRoom;
            safe(_root.minimapClip)._visible = false;
            safe(_root.hud)._visible = false;
            $.onEnterFrame = undefined;
        };
        /**
         * Puts the picture for the direction of the vector vectorX, vectorY into `$.tmp1`: 1 for x not above 0, 2 for x above 0, 3 for y
         * not below 0, 4 for y below 0; 4 more for kind 19 with bossVariant.
         */
        $.pickDirectionFrame = function pickDirectionFrame(): void {
            if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                if ($.vectorX > 0) {
                    $.tmp1 = 2;
                } else {
                    $.tmp1 = 1;
                }
            } else if ($.vectorY < 0) {
                $.tmp1 = 4;
            } else {
                $.tmp1 = 3;
            }
        };
        /**
         * Once per room after the boss is dead: creates the trapdoor and an item, or the chest at the end of the game, sets the unlocks
         * for the character and the chapter and counts killed bosses.
         */
        $.rewardBossKill = function rewardBossKill(): void {
            if (!$.current?.isDeathHandled && !$.bossRewardGiven) {
                $.bossRewardGiven = true;
                safe($.current).isDeathHandled = true;
                if (_root.floorNumber != 8 && (_root.floorNumber != 6 || _root.unlocks?.[Unlock.TheWomb]) && _root.floorNumber != 9) {
                    $.createThing(320, 200, 0, 0, 0, 0, Kind.Trapdoor);
                    $.createThing(320, 360, 0, 0, 0, 0, Kind.ItemPickup);
                    $.tmp1 = $.getTileAt(320, 200);
                    $.destroyCell($.tmp1);
                    $.tmp1 = $.getTileAt(320, 360);
                    $.destroyCell($.tmp1);
                } else if (_root.floorNumber == 6) {
                } else {
                    if (_root.floorNumber == 9) {
                        let loc2: any = [55, 59, 60, 63, 62, 61];
                        safe(_root.unlocks)[loc2?.[_root.character]] = true;
                    } else {
                        safe(_root.unlocks)[Unlock.Judas] = true;
                        if (_root.character == Character.Eve) {
                            safe(_root.unlocks)[Unlock.Razor] = true;
                        } else if (_root.character == Character.BlueBaby) {
                            safe(_root.unlocks)[Unlock.TheD6] = true;
                        } else if (!(_root.character < 1)) {
                            safe(_root.unlocks)[25 + _root.character] = true;
                        }
                    }
                    safe(_root.saveFile?.data).wins++;
                    if (_root.saveFile?.data?.wins > 10 && _root.floorNumber != 9) {
                        $.createThing(320, 280, 0, 0, 0, 0, Kind.Trapdoor);
                    } else {
                        $.createThing(320, 280, 0, 0, 0, 0, Kind.EndChest);
                    }
                }
                if (_root.floorNumber == 2 || _root.floorNumber == 4 || _root.floorNumber == 6 || _root.floorNumber == 8) {
                    if (_root.isUnhurt) {
                        safe(_root.unlocks)[48 + _root.floorNumber / 2] = true;
                    }
                    _root.isUnhurt = true;
                }
                safe(_root.chapterClearCount)[_root.floorNumber]++;
                safe(_root.killedBosses)[_root.bossNumber] = true;
                if (!(_root.bossNumber < 9) && !(_root.bossNumber > 12) || _root.bossNumber == Boss.HeadlessHorseman) {
                    _root.horsemenKilled++;
                }
                if (_root.killedBosses?.[Boss.Monstro] && _root.killedBosses?.[Boss.LarryJr] && _root.killedBosses?.[Boss.DukeOfFlies] && _root.killedBosses?.[Boss.Gemini]) {
                    safe(_root.unlocks)[Unlock.MonstrosTooth] = true;
                }
                if (_root.killedBosses?.[Boss.Chub] && _root.killedBosses?.[Boss.Gurdy] && _root.killedBosses?.[Boss.Peep] && _root.killedBosses?.[Boss.Fistula]) {
                    safe(_root.unlocks)[Unlock.LilChubby] = true;
                }
                if (_root.killedBosses?.[Boss.MonstroII] && _root.killedBosses?.[Boss.Mom] && _root.killedBosses?.[Boss.Loki]) {
                    safe(_root.unlocks)[Unlock.LokisHorns] = true;
                }
                if (_root.killedBosses?.[Boss.Famine] && _root.killedBosses?.[Boss.Pestilence] && _root.killedBosses?.[Boss.War] && _root.killedBosses?.[Boss.Death] && !(_root.horsemenKilled < 4)) {
                    safe(_root.unlocks)[Unlock.Bandage] = true;
                }
                if (_root.floorNumber == 2) {
                    safe(_root.unlocks)[Unlock.RadioactiveSpider] = true;
                }
                if (_root.floorNumber == 4) {
                    safe(_root.unlocks)[Unlock.Spelunker] = true;
                }
                if (!(_root.chapterClearCount?.[2] < 25)) {
                    safe(_root.unlocks)[Unlock.SomethingFromTheFuture] = true;
                }
                if (!(_root.chapterClearCount?.[4] < 20)) {
                    safe(_root.unlocks)[Unlock.SomethingCute] = true;
                }
                if (!(_root.chapterClearCount?.[6] < 15)) {
                    safe(_root.unlocks)[Unlock.SomethingSticky] = true;
                }
            }
        };
        /**
         * Computes the pause between two shots from the items and stores it in `fire` of the thing, for the player also in
         * _root.tearDelay.
         */
        $.resetFireDelay = function resetFireDelay(thing: Thing): void {
            let tearsUp = $.itemCounts?.[Item.NumberOne] * 1.5 + ($.itemCounts?.[Item.WireCoatHanger] + $.itemCounts?.[Item.ThePact] + $.itemCounts?.[Item.TheSadOnion] + $.itemCounts?.[Item.OddMushroomSmall]) * 0.7 + $.itemCounts?.[Item.WiggleWorm] * 0.4 + ($.itemCounts?.[Item.TheHalo] + $.itemCounts?.[Item.TheSmallRock]) * 0.2;
            if ($.itemCounts?.[Item.OddMushroomSmall]) {
                tearsUp++;
            }
            tearsUp = Math.sqrt(1 + tearsUp * 1.3);
            safe(thing).fire = Math.max(5, 16 - tearsUp * 6);
            if ($.itemCounts?.[Item.ChocolateMilk]) {
                safe(thing).fire *= 0.8;
            }
            if ($.itemCounts?.[Item.TheInnerEye]) {
                safe(thing).fire *= 2.1;
                safe(thing).fire += 3;
            }
            if (eq(thing, $.player)) {
                _root.tearDelay = thing?.fire;
            }
        };
        /**
         * Shoots several enemy shots with random spread, at the player or in all directions. A scale of 0 switches an axis off, any
         * other one also forbids one of its two directions. Several Monstros (kind 20) shoot fewer.
         */
        $.fireShotBurst = function fireShotBurst(shotCount: number, isAimed: boolean, extraArc: number, aimScaleX: number, aimScaleY: number): undefined {
            $.tmp1 = $.current?.positionX;
            $.tmp2 = $.current?.positionY;
            $.tmp3 = 10;
            if (!(extraArc > 0)) {
                extraArc = 0;
            }
            if ($.previousBossBarCount > 1 && $.current?.kind == Kind.Monstro) {
                shotCount *= 0.6;
            }
            if ($.previousBossBarCount > 2 && $.current?.kind == Kind.Monstro) {
                shotCount *= 0.8;
            }
            for ($.i = 0; $.i < shotCount; $.i++) {
                if (isAimed) {
                    $.vectorX = $.vectorY = 0;
                    if (aimScaleX != 0 || aimScaleX == undefined) {
                        $.vectorX = $.current?.positionX - $.player?.positionX;
                    }
                    if (aimScaleY != 0 || aimScaleY == undefined) {
                        $.vectorY = $.current?.positionY - $.player?.positionY;
                    }
                    if (aimScaleY) {
                        if (aimScaleY * $.vectorY > 0) {
                            $.vectorY = 0;
                        }
                        $.vectorY *= Math.abs(aimScaleY);
                    }
                    if (aimScaleX) {
                        if (aimScaleX * $.vectorX > 0) {
                            $.vectorX = 0;
                        }
                        $.vectorX *= Math.abs(aimScaleX);
                    }
                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                    $.distance = -7 / $.distance;
                    $.vectorX *= $.distance;
                    $.vectorY *= $.distance;
                    $.tmp14 = Math.random() * 3.5;
                    if ($.current?.wormSegment && shotCount == 1) {
                        $.tmp14 *= 3;
                    }
                    $.vectorX += $.getRandomVectorPart($.tmp14);
                    $.vectorY += $.getRandomVectorPart();
                } else {
                    $.vectorX = $.getRandomVectorPart(7);
                    $.vectorY = $.getRandomVectorPart();
                }
                $.tmp0 = Math.random() * 6;
                $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, $.vectorX, $.vectorY, 0, Kind.EnemyShot, $.current?.kind);
                safe($.other).fallAcceleration = 0.32 + extraArc * 0.1;
                safe($.other).fallSpeed = -random(30) * 0.8 + 5 - extraArc;
                safe($.other?.sprite)._xscale = safe($.other?.sprite)._yscale = 90 + random(2) * 40 + Math.random() * 5;
                if ($.current?.kind == Kind.Scolex) {
                    safe($.other).heightOffset -= 50;
                }
            }
        };
        /**
         * Leaves the room and builds a new floor: with `isNewRun` everything starts from the beginning, otherwise the next chapter
         * follows, with a cutscene unless it is skipped.
         */
        $.startNextFloor = function startNextFloor(isNewRun: boolean): void {
            if (isNewRun) {
                _root.playerHp = 100;
                $.resetRun();
                if (gone($)) return;
                _root.isNewRun = true;
            } else {
                _root.playGetUp = true;
                _root.floorNumber++;
                _root.showsFloorCutscene = true;
            }
            _root.roomLayouts = undefined;
            _root.exitDoor = -1;
            _root.playerStartX = _root.playerEntryY = 0;
            $.leaveRoom();
            _root.gotoAndStop("reset");
            if (gone($)) return;
        };
        /**
         * Shoots what the items of the player give in the direction vectorX, vectorY: tears, lasers, bombs or rockets, with double,
         * triple and quad shots. Then the familiars in `shootingFamiliars` shoot too if their own pause is over. loc2 is the bomb in the
         * first part and the familiar in the second.
         */
        $.firePlayerWeapon = function firePlayerWeapon(): void {
            let loc2;
            $.shootPoseTimer = Math.max(7, $.shootPoseTimer);
            if ($.itemCounts?.[Item.ChocolateMilk] || $.itemCounts?.[Item.Brimstone] && ($.vectorX != 0 || $.vectorY != 0)) {
                $.chargeDirectionX = $.vectorX;
                $.chargeDirectionY = $.vectorY;
                if ($.chargeStartFrame == undefined) {
                    $.chargeStartFrame = $.roomFrame + Math.max(0, _root.tearDelay - 10) * 4;
                    $.debugMessage = $.chargeStartFrame;
                    $.lastChargeStart = $.chargeStartFrame;
                }
            }
            if ($.vectorX != 0 || $.vectorY != 0) {
                $.aimX = $.vectorX;
                $.aimY = $.vectorY;
            }
            if ($.current?.fire < 0 && (!$.itemCounts?.[Item.ChocolateMilk] && !$.itemCounts?.[Item.Brimstone] || $.chargeReleased || _root.heldThrowable) && !($.unicornTimer > 0) && ($.vectorX != 0 || $.vectorY != 0)) {
                $.resetFireDelay($.current);
                if ($.itemCounts?.[Item.Brimstone] && !_root.heldThrowable) {
                    safe($.current).fire = 20;
                    $.tmp11 = true;
                    safe($.current).aimX = $.vectorX;
                    safe($.current).aimY = $.vectorY;
                    safe($.current).velocityX *= 0.7;
                    safe($.current).velocityY *= 0.7;
                } else if ($.tmp11 = $.itemCounts?.[Item.Technology] && !_root.heldThrowable && !$.itemCounts?.[Item.DrFetus]) {
                    safe($.current).aimX = $.vectorX;
                    safe($.current).aimY = $.vectorY;
                    $.current?.sprite?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.facingDirection);
                    $.fireLaser($.current, true);
                    _root.playSound("RedLightning_Zap_" + random(3) + ".mp", 60);
                    $.firedLaser = true;
                    $.vectorX = $.current?.aimX;
                    $.vectorY = $.current?.aimY;
                } else {
                    $.firedLaser = false;
                }
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                $.distance = 10 / $.distance;
                $.vectorX *= $.distance;
                $.vectorY *= $.distance;
                $.aimX = $.vectorX;
                $.aimY = $.vectorY;
                $.vectorX += $.current?.velocityX * 0.6;
                $.vectorY += $.current?.velocityY * 0.6;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                if ($.distance < 10) {
                    $.distance = 10 / $.distance;
                    $.vectorX *= $.distance;
                    $.vectorY *= $.distance;
                }
                if ($.tearEyeSide == 1 && !_root.ownedCostumes?.[11]) {
                    $.tearEyeSide = -1;
                } else {
                    $.tearEyeSide = 1;
                }
                $.aux1 = 0.3 + Math.random() * 0.2;
                if ($.itemCounts?.[Item.TheInnerEye]) {
                    $.aux1 = 0.8;
                    $.tearEyeSide = 1;
                }
                $.tmp1 = $.current?.positionX - $.vectorY * $.tearEyeSide * $.aux1;
                $.tmp2 = $.current?.positionY + $.vectorX * $.tearEyeSide * $.aux1;
                if (!$.firedLaser) {
                    _root.playSound("Tears_Fire_" + random(3) + ".mp");
                }
                if (either($.itemCounts?.[Item.MomsEye] && (random(2) == 0 || $.itemCounts?.[Item.TheInnerEye]), $.itemCounts?.[Item.LokisHorns] && random(8) == 0)) {
                    $.tmp1 = $.current?.positionX;
                    $.tmp2 = $.current?.positionY;
                    $.createThing($.tmp1, $.tmp2, 0, -$.aimX, -$.aimY, 0, Kind.Tear);
                    if ($.itemCounts?.[Item.LokisHorns]) {
                        $.createThing($.tmp1, $.tmp2, 0, -$.aimY, $.aimX, 0, Kind.Tear);
                        $.createThing($.tmp1, $.tmp2, 0, $.aimY, -$.aimX, 0, Kind.Tear);
                    }
                }
                if (!$.tmp11) {
                    loc2 = $.createThing($.tmp1, $.tmp2, 0, $.vectorX, $.vectorY, 0, Kind.Tear);
                    if ($.itemCounts?.[Item.DrFetus] && !_root.heldThrowable) {
                        safe($.current).fire *= 3;
                        safe($.current).fire += 10;
                        $.distance = 14 / $.getVectorLength(loc2?.velocityX, loc2?.velocityY);
                        safe(loc2).velocityX *= $.distance;
                        safe(loc2).velocityY *= $.distance;
                        safe(loc2).kind = Kind.Bomb;
                        $.attachPicture(loc2, 4);
                        loc2?.sprite?.sprite?.gotoAndPlay?.(30);
                        safe(loc2).lastActionFrame = $.roomFrame;
                        safe(loc2).splatColor = -10;
                        safe(loc2).isFlying = false;
                        safe(loc2).damage *= 3;
                        if ($.itemCounts?.[Item.MrMega]) {
                            safe(loc2).damage += 50;
                            safe(loc2)._xscale = safe(loc2)._yscale = 123;
                            if ($.itemCounts?.[Item.MrMega]) {
                                safe(loc2).subtype = 5;
                            }
                        }
                    } else if (_root.heldThrowable) {
                        if (!eq(loc2, $.player)) {
                            _root.heldThrowable = false;
                            safe(loc2).carriedBomb = true;
                            $.attachPicture(loc2, 2);
                            $.setTint(loc2, 1, 1, 1, 0, 0, 0);
                            loc2?.sprite?.gotoAndStop?.("head");
                            safe(loc2).heightOffset -= 10;
                            safe(loc2).fallSpeed += 1.2;
                            $.current?.sprite?.sprite?.sprite?.gotoAndStop?.(29);
                        }
                    } else if ($.itemCounts?.[Item.TheInnerEye]) {
                        safe(loc2).velocityX -= $.vectorY * 0.05;
                        safe(loc2).velocityY += $.vectorX * 0.05;
                        $.tmp1 = $.current?.positionX + $.vectorY * $.tearEyeSide * $.aux1;
                        $.tmp2 = $.current?.positionY - $.vectorX * $.tearEyeSide * $.aux1;
                        $.createThing($.tmp1, $.tmp2, 0, $.vectorX + $.vectorY * 0.05, $.vectorY - $.vectorX * 0.05, 0, Kind.Tear);
                        $.tmp1 = $.current?.positionX + $.vectorX;
                        $.tmp2 = $.current?.positionY + $.vectorY;
                        $.createThing($.tmp1, $.tmp2, 0, $.vectorX, $.vectorY, 0, Kind.Tear);
                    }
                }
                $.shootPoseTimer = 7 + $.current?.fire * 0.45;
                if ($.itemCounts?.[Item.Brimstone]) {
                    if (loc2?.carriedBomb) {
                        $.facingDirection = 1;
                        $.shootPoseTimer = 1;
                        $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.(1);
                    } else {
                        $.shootPoseTimer = 24;
                    }
                }
                $.chargeReleased = $.chargeStartFrame = undefined;
            } else if ($.current?.familiarFireDelay < 0) {
                safe($.current).familiarFireDelay = 10;
                $.vectorX = $.aimX;
                $.vectorY = $.aimY;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                $.distance = 10 / $.distance;
                $.vectorX *= $.distance;
                $.vectorY *= $.distance;
                $.aimX = $.vectorX;
                $.aimY = $.vectorY;
                $.vectorX += $.current?.velocityX * 0.6;
                $.vectorY += $.current?.velocityY * 0.6;
                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                if ($.distance < 10) {
                    $.distance = 10 / $.distance;
                    $.vectorX *= $.distance;
                    $.vectorY *= $.distance;
                }
                $.aux1 = 0.3 + Math.random() * 0.2;
                if ($.itemCounts?.[Item.TheInnerEye]) {
                    $.aux1 = 0.8;
                    $.tearEyeSide = 1;
                }
                $.tmp1 = $.current?.positionX;
                $.tmp2 = $.current?.positionY;
                for ($.index = 0; $.index < $.shootingFamiliars?.length; $.index++) {
                    loc2 = $.shootingFamiliars?.[$.index];
                    if ($.roomFrame - loc2?.lastActionFrame > $.current?.familiarFireDelay + 3 && !loc2?.extraLifeType && !loc2?.pickupGiverType) {
                        if (loc2?.isLittleChubby) {
                            safe(loc2).passesThroughEnemies = false;
                            safe(loc2).launchState = true;
                            safe(loc2).velocityX = $.vectorX;
                            safe(loc2).velocityY = $.vectorY;
                            safe(loc2).positionX = $.player?.positionX;
                            safe(loc2).positionY = $.player?.positionY;
                            if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                $.faceSideways($.vectorX, loc2?.sprite);
                                loc2?.sprite?.gotoAndStop?.(35);
                            } else if ($.vectorY < 0) {
                                loc2?.sprite?.gotoAndStop?.(36);
                            } else {
                                loc2?.sprite?.gotoAndStop?.(37);
                            }
                            safe(loc2).lastActionFrame = $.roomFrame + 80;
                            safe(loc2).damage = 3.5;
                        } else if (loc2?.babyType != 5) {
                            loc2?.sprite?.gotoAndStop?.($.facingDirection + 4);
                            safe(loc2).lastActionFrame = $.roomFrame;
                            if (loc2?.hasLaser) {
                                loc2?.sprite?.gotoAndStop?.($.facingDirection + 45);
                                $.tmp1 = 1 / $.getVectorLength($.vectorX, $.vectorY);
                                safe(loc2).aimX = $.vectorX * $.tmp1;
                                safe(loc2).aimY = $.vectorY * $.tmp1;
                                $.laserDamage = 3;
                                $.fireLaser(loc2, 2);
                                _root.playSound("RedLightning_Zap_" + random(3) + ".mp", 60);
                            } else {
                                if (!$.firedLaser) {
                                    _root.playSound("Tears_Fire_" + random(3) + ".mp");
                                }
                                if (loc2?.firesStrongTears) {
                                    $.familiarTearKind = 2;
                                } else if (loc2?.babyType > 1) {
                                    $.familiarTearKind = loc2?.babyType;
                                } else {
                                    $.familiarTearKind = 1;
                                }
                                $.tmp1 = loc2?.positionX;
                                $.tmp2 = loc2?.positionY;
                                $.tmp10 = $.hasDevilPower;
                                $.hasDevilPower = loc2?.firesStrongTears;
                                let shotY = $.createThing($.tmp1, $.tmp2, 0, $.vectorX, $.vectorY, 0, Kind.Tear);
                                safe(shotY?.sprite)._xscale *= 0.8;
                                safe(shotY?.sprite)._yscale *= 0.8;
                                if (loc2?.babyType == 4) {
                                    loc2?.sprite?.gotoAndStop?.($.facingDirection + 68);
                                } else if (loc2?.babyType == 3) {
                                    loc2?.sprite?.gotoAndStop?.($.facingDirection + 59);
                                } else if (loc2?.meatLevel) {
                                    loc2?.sprite?.gotoAndStop?.($.facingDirection + 27);
                                } else if (loc2?.firesStrongTears) {
                                    loc2?.sprite?.gotoAndStop?.($.facingDirection + 13);
                                }
                                $.hasDevilPower = $.tmp10;
                            }
                            if (!$.itemCounts?.[Item.DrFetus]) {
                                $.index++;
                            }
                        }
                    }
                }
                $.familiarPoseTimer = 7 + $.current?.familiarFireDelay * 0.45;
            }
            if ($.shootPoseTimer > 8 || _root.weaponLook == 7 && !$.itemCounts?.[Item.Technology] && !$.itemCounts?.[Item.Brimstone]) {
                if ($.itemCounts?.[Item.Technology] && $.itemCounts?.[Item.WiggleWorm]) {
                    $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.facingDirection + 8);
                } else {
                    $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.facingDirection + 4);
                }
            } else {
                $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.facingDirection);
            }
        };
        /**
         * Returns true and sets the direction of the charge if the player is in the same row or column within 200 and visible. Mode 2
         * does not look for obstacles, no mode uses isWideLineClear, any other isWallFreeLine.
         */
        $.tryStartCharge = function tryStartCharge(sightMode: boolean | number): boolean | undefined {
            $.getTilePosition($.current?.tileIndex);
            $.tmp3 = $.vectorX;
            $.tmp4 = $.vectorY;
            $.tmp5 = random(8);
            $.tmp1 = $.player?.positionX + $.player?.velocityX * $.tmp5;
            $.tmp2 = $.player?.positionY + $.player?.velocityY * $.tmp5;
            if ($.getAlignedDistance($.tmp3, $.tmp4, $.tmp1, $.tmp2, 200)) {
                if (!sightMode) {
                    $.tmp3 = $.isWideLineClear($.tmp3, $.tmp4, $.tmp1, $.tmp2);
                } else {
                    $.tmp3 = $.isWallFreeLine($.tmp3, $.tmp4, $.tmp1, $.tmp2);
                }
                if ($.tmp3) {
                    $.tmp1 = 1;
                    if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                        $.vectorY = 0;
                        if ($.vectorX < 0) {
                            $.vectorX = $.tmp1;
                        } else {
                            $.vectorX = -$.tmp1;
                        }
                    } else {
                        $.vectorX = 0;
                        if ($.vectorY < 0) {
                            $.vectorY = $.tmp1;
                        } else {
                            $.vectorY = -$.tmp1;
                        }
                    }
                    safe($.current).aimX = $.vectorX;
                    safe($.current).aimY = $.vectorY;
                    return true;
                }
            }
        };
        /**
         * One frame of a familiar: its kind of movement (behind the player, around him, chasing enemies, collecting things), its
         * pictures and its gifts. Shooting familiars get their kind in `babyType` anew in every frame, by the order in the row.
         */
        $.updateFamiliar = function updateFamiliar(): void {
            safe($.current).dealsContactDamage = $.current?.kind == Kind.Familiar && !!($.current?.altState && $.current?.isFly || $.current?.meatLevel || $.current?.launchState || $.current?.isGuardianAngel || $.current?.birdType);
            safe($.current).ignoresWalls = true;
            $.setTint($.current, 1, 1, 1, 0, 0, 0);
            safe($.current).firesStrongTears = false;
            if ($.current?.meatLevel && $.current?.meatLevel != 5) {
                if ($.current?.isSecondMeat) {
                    safe($.current).meatLevel = Math.min(4, $.itemCounts?.[Item.CubeOfMeat] - 4);
                } else {
                    safe($.current).meatLevel = Math.min(4, $.itemCounts?.[Item.CubeOfMeat]);
                }
            }
            if ($.current?.meatLevel > 2 || $.current?.birdType) {
                if (random(4) == 0 && !$.current?.birdType) {
                    $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() * 0.3 + 0.1);
                }
                safe($.current).ignoresWalls = false;
                if ($.roomFrame % 14 == 0) {
                    safe($.current).alreadyHit = [];
                }
                if ($.current?.birdType) {
                    safe($.current).ignoresWalls = true;
                    safe($.current).damage = 2;
                    $.current?.sprite?.gotoAndStop?.(83);
                } else if ($.current?.meatLevel == 5) {
                    safe($.current).damage = 7;
                    if ($.skin == 5) {
                        $.current?.sprite?.gotoAndStop?.(80);
                    } else if ($.skin == 7) {
                        $.current?.sprite?.gotoAndStop?.(81);
                    } else {
                        $.current?.sprite?.gotoAndStop?.(79);
                    }
                    safe($.current).chaseSpeed = _root.playerSpeed * 2;
                } else if ($.current?.meatLevel > 3) {
                    safe($.current)._xscale = safe($.current)._yscale = 143;
                    safe($.current).damage = 5.5;
                    safe($.current).chaseSpeed = 2.2;
                    $.current?.sprite?.gotoAndStop?.(54);
                } else {
                    safe($.current).damage = 3.5;
                    safe($.current).chaseSpeed = 1.8;
                    $.current?.sprite?.gotoAndStop?.(54);
                }
                safe($.current).passesThroughEnemies = false;
                if ($.current?.linked?.isEnding) {
                    safe($.current).linked = $.player;
                    safe($.current).fire = 50 - $.current?.damage * 5;
                }
                if ($.current?.linked == undefined || eq($.current?.linked, $.momsHeart) && !$.current?.linked?.isTangible) {
                    safe($.current).linked = $.player;
                    safe($.current).fire = 5;
                }
                $.other = $.current?.linked;
                if (eq($.other, $.player)) {
                    $.tmp1 = 80;
                } else {
                    $.tmp1 = 20;
                }
                safe($.current).fire--;
                if ($.roomFrame % 4 == 0 || $.current?.isApproaching == undefined) {
                    safe($.current).isApproaching = !$.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, $.tmp1) && !($.current?.fire > 0);
                }
                if ($.current?.isApproaching) {
                    if ($.current?.birdType) {
                        $.vectorX = $.other?.positionX - $.current?.positionX;
                        $.vectorY = $.other?.positionY - $.current?.positionY;
                        $.distance = $.getVectorLength($.vectorX, $.vectorY);
                        $.distance = 1 / $.distance;
                        $.vectorX *= $.distance;
                        $.vectorY *= $.distance;
                        safe($.current).velocityX += $.vectorX;
                        safe($.current).velocityY += $.vectorY;
                    } else {
                        $.walkTo($.current, $.other?.positionX, $.other?.positionY, $.current?.chaseSpeed);
                    }
                }
                if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) > 2) {
                    $.current?.sprite?.sprite?.gotoAndStop?.(2);
                    $.faceSideways($.current?.velocityX, $.current);
                    $.current?.sprite?.sprite?.head?.gotoAndStop?.(5);
                } else {
                    $.current?.sprite?.sprite?.head?.gotoAndStop?.(1);
                    $.current?.sprite?.sprite?.gotoAndStop?.(1);
                }
                if ($.lastEnemyCount > 0 && (eq($.other, $.player) || $.current?.fire < 200) && $.roomFrame % 13 == 0) {
                    $.tmp2 = false;
                    if (random(2) == 0) {
                        $.tmp6 = $.player?.positionX;
                        $.tmp7 = $.player?.positionY;
                    } else {
                        $.tmp6 = $.current?.positionX;
                        $.tmp7 = $.current?.positionY;
                    }
                    for ($.j of keys($.things)) {
                        $.other = $.things?.[$.j];
                        if ($.other?.kind > 9 && !$.other?.isEnding) {
                            if ($.getDistanceWithin($.other?.positionX, $.other?.positionY, $.tmp6, $.tmp7, 65 + $.current?.damage * 15)) {
                                if (!eq($.other, $.momsHeart) && !$.other?.momPart && !($.other?.satanPhase < 3) || $.other?.isTangible) {
                                    $.tmp2 = $.other;
                                }
                            }
                        }
                    }
                    if ($.tmp2 && !eq($.current?.linked, $.tmp2)) {
                        safe($.current).fire = 5;
                        safe($.current).linked = $.tmp2;
                    }
                }
                if ($.current?.birdType) {
                    safe($.current).velocityX *= 0.9;
                    safe($.current).velocityY *= 0.9;
                } else {
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                }
            } else if ($.current?.isLittleChubby && $.current?.launchState) {
                if ($.blocksShot($.current?.positionX + $.current?.velocityX, $.current?.positionY + $.current?.velocityY) || $.current?.launchState > 1) {
                    $.damageTile($.getTileAt($.current?.positionX, $.current?.positionY));
                    if ($.current?.launchState > 1) {
                        safe($.current).launchState++;
                    } else {
                        safe($.current).launchState = 2;
                    }
                    safe($.current).velocityX *= 0.5;
                    safe($.current).velocityY *= 0.5;
                    if ($.current?.launchState > 10) {
                        safe($.current).launchState = false;
                    }
                }
            } else if ($.current?.isFly || $.current?.meatLevel || $.current?.isGuardianAngel) {
                $.tmp1 = $.player?.positionX - 2;
                $.tmp2 = $.player?.positionY - 4;
                if ($.current?.altState) {
                    if ($.roomFrame % 2 == 0) {
                        safe($.current).alreadyHit = [];
                    }
                    if ($.current?.altState == 2) {
                        $.current?.sprite?.gotoAndStop?.(19);
                        safe($.current).damage = 2;
                        $.tmp11 = $.roomFrame * 0.013 * 3.141592653589793;
                        if ($.itemCounts?.[Item.GuardianAngel]) {
                            $.tmp11 *= 1.5;
                        }
                        safe($.current).positionX = $.tmp1 + Math.sin($.tmp11) * 110;
                        safe($.current).positionY = $.tmp2 + Math.cos($.tmp11) * 90;
                    } else {
                        $.current?.sprite?.gotoAndStop?.(21);
                        safe($.current).damage = 5;
                        $.tmp11 = -$.roomFrame * 0.02 * 3.141592653589793;
                        if ($.itemCounts?.[Item.GuardianAngel]) {
                            $.tmp11 *= 1.5;
                        }
                        safe($.current).positionX = $.tmp1 + Math.sin($.tmp11) * 60;
                        safe($.current).positionY = $.tmp2 + Math.cos($.tmp11) * 45;
                    }
                } else {
                    if ($.current?.isGuardianAngel) {
                        safe($.current).damage = 7;
                        if ($.roomFrame % 18 == 0) {
                            safe($.current).alreadyHit = [];
                        }
                        $.current?.sprite?.gotoAndStop?.(97);
                    } else if ($.current?.meatLevel) {
                        safe($.current).damage = 7;
                        if ($.roomFrame % 18 == 0) {
                            safe($.current).alreadyHit = [];
                        }
                        if (!($.current?.meatLevel > 1)) {
                            $.current?.sprite?.gotoAndStop?.(22);
                        } else {
                            $.tmp11 += 11;
                            safe($.current).firesStrongTears = true;
                            if ($.current?.lastActionFrame + 4 < $.roomFrame) {
                                $.current?.sprite?.gotoAndStop?.($.facingDirection + 23);
                            }
                            $.shootingFamiliars?.push?.($.current);
                        }
                    } else {
                        $.current?.sprite?.gotoAndStop?.(20);
                    }
                    $.orbitalIndices?.push?.($.index);
                    $.tmp12 = $.roomFrame * 0.03;
                    if ($.itemCounts?.[Item.GuardianAngel]) {
                        $.tmp12 *= 2;
                    }
                    $.tmp11 = ($.tmp12 + $.orbitalCount * $.orbitalSpacing) * 3.141592653589793;
                    safe($.current).positionX = $.tmp1 + Math.sin($.tmp11) * 25;
                    safe($.current).positionY = $.tmp2 + Math.cos($.tmp11) * 20;
                    if ($.current?.isFly) {
                        $.lastOrbitalFly = $.current;
                    }
                    $.orbitalCount++;
                    if ($.orbitalCount > 3) {
                        safe($.lastOrbitalFly).isFinished = true;
                    }
                    _root.debugText = $.orbitalCount;
                }
                safe($.current).velocityX *= 0.8;
                safe($.current).velocityY *= 0.8;
            } else {
                safe($.current).passesThroughEnemies = true;
                $.tmp1 = !!(eq($.lastFollower, $.player) || $.lastFollower?.isLittleChubby || $.lastFollower?.firesStrongTears || $.lastFollower?.babyKind) && !$.current?.isLittleChubby;
                safe($.current).babyType = 0;
                if ($.tmp1) {
                    if ($.itemCounts?.[Item.RoboBaby] && $.lastBabyType != 2) {
                        $.lastBabyType = safe($.current).babyType = 2;
                    } else if ($.itemCounts?.[Item.SisterMaggy] && $.lastBabyType != 1) {
                        $.lastBabyType = safe($.current).babyType = 1;
                    } else if ($.itemCounts?.[Item.LittleGish] && $.lastBabyType != 3) {
                        $.lastBabyType = safe($.current).babyType = 3;
                    } else if ($.itemCounts?.[Item.DemonBaby] && $.lastBabyType != 5) {
                        $.lastBabyType = safe($.current).babyType = 5;
                    } else if ($.itemCounts?.[Item.LittleSteve] && $.lastBabyType != 4) {
                        $.lastBabyType = safe($.current).babyType = 4;
                    }
                }
                safe($.current).hasLaser = $.current?.babyType == 2;
                safe($.current).firesStrongTears = $.current?.babyType == 1;
                $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.lastFollower?.positionX, $.lastFollower?.positionY, 100000);
                $.tmp1 = 20;
                $.tmp2 = $.distance < 75;
                if ($.distance > $.tmp1) {
                    $.distance = ($.distance - $.tmp1) / $.distance * 0.1;
                    safe($.current).positionX -= $.vectorX * $.distance;
                    safe($.current).positionY -= $.vectorY * $.distance;
                }
                if (!$.current?.isLittleChubby || $.tmp2) {
                    $.shootingFamiliars?.push?.($.current);
                } else {
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                }
                $.lastFollower = $.current;
                if ($.current?.isLittleChubby) {
                    $.current?.sprite?.gotoAndStop?.(34);
                } else if ($.current?.extraLifeType) {
                    if ($.current?.extraLifeType == 2) {
                        $.current?.sprite?.gotoAndStop?.(77);
                    } else {
                        $.current?.sprite?.gotoAndStop?.(33);
                    }
                } else if ($.current?.pickupGiverType) {
                    if ($.current?.pickupGiverType == 4) {
                        $.current?.sprite?.gotoAndStop?.(95);
                    } else if ($.current?.pickupGiverType == 3) {
                        $.current?.sprite?.gotoAndStop?.(75);
                    } else if ($.current?.pickupGiverType == 2) {
                        $.current?.sprite?.gotoAndStop?.(52);
                    } else {
                        $.current?.sprite?.gotoAndStop?.(40);
                    }
                    if ($.current?.sprite?.sprite?._currentframe > 1 || !(_root.pickupGiverCharge < 1)) {
                        $.current?.sprite?.sprite?.nextFrame?.();
                        if ($.current?.sprite?.sprite?._currentframe == 4) {
                            _root.pickupGiverCharge = 0;
                            switch ($.current?.pickupGiverType) {
                                case 4:
                                    $.tmp1 = 5.04;
                                    break;
                                case 3:
                                    $.tmp1 = 5.0103;
                                    break;
                                case 2:
                                    $.tmp1 = 5.0102;
                                    _root.playSound("kiss_lips1.wav");
                                    break;
                                case 1:
                                    $.tmp1 = 5.02;
                            }
                            $.other = $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, $.tmp1);
                            if ($.current?.pickupGiverType > 1 && $.current?.pickupGiverType < 4) {
                                safe($.other).subtype = $.current?.pickupGiverType;
                            }
                        }
                    }
                } else {
                    safe($.current).babyKind = true;
                    if ($.current?.lastActionFrame + 4 < $.roomFrame) {
                        if ($.current?.babyType == 5) {
                            if ($.current?.facingDirection == undefined) {
                                safe($.current).facingDirection = 1;
                            }
                            $.current?.sprite?.gotoAndStop?.($.current?.facingDirection + 84);
                            if ($.roomFrame % 10 == 0) {
                                $.tmp2 = false;
                                for ($.j of keys($.things)) {
                                    $.other = $.things?.[$.j];
                                    if ($.other?.kind > 9 && !$.other?.isEnding) {
                                        if ($.getDistanceWithin($.other?.positionX, $.other?.positionY, $.current?.positionX, $.current?.positionY, 150)) {
                                            if ($.isThinLineClear($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY)) {
                                                if ($.other?.isTangible) {
                                                    $.tmp2 = $.other;
                                                }
                                            }
                                        }
                                    }
                                }
                                if ($.tmp2 && !eq($.current?.linked, $.tmp2)) {
                                    $.other = safe($.current).linked = $.tmp2;
                                } else {
                                    $.other = $.current?.linked;
                                }
                                if (eq($.other, $.player) || $.other?.isEnding) {
                                    $.other = safe($.current).linked = undefined;
                                }
                                if (!$.tmp2) {
                                    if (!$.isThinLineClear($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY)) {
                                        $.other = safe($.current).linked = undefined;
                                    }
                                }
                                if ($.other) {
                                    $.vectorX = $.current?.positionX - $.other?.positionX;
                                    $.vectorY = $.current?.positionY - $.other?.positionY;
                                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                    $.distance = 8 / $.distance;
                                    $.vectorX *= $.distance;
                                    $.vectorY *= $.distance;
                                    $.familiarTearKind = 5;
                                    if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                        if ($.vectorX < 0) {
                                            safe($.current).facingDirection = 2;
                                        } else {
                                            safe($.current).facingDirection = 4;
                                        }
                                    } else if ($.vectorY > 0) {
                                        safe($.current).facingDirection = 3;
                                    } else {
                                        safe($.current).facingDirection = 1;
                                    }
                                    $.current?.sprite?.gotoAndStop?.($.current?.facingDirection + 88);
                                    $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, -$.vectorX, -$.vectorY, 0, Kind.Tear);
                                } else {
                                    safe($.current).facingDirection = 1;
                                }
                            }
                        } else if ($.current?.babyType == 4) {
                            $.current?.sprite?.gotoAndStop?.($.facingDirection + 64);
                        } else if ($.current?.babyType == 3) {
                            $.current?.sprite?.gotoAndStop?.($.facingDirection + 55);
                        } else if ($.current?.hasLaser) {
                            $.current?.sprite?.gotoAndStop?.($.facingDirection + 41);
                        } else if ($.current?.firesStrongTears) {
                            $.current?.sprite?.gotoAndStop?.($.facingDirection + 9);
                        } else {
                            $.current?.sprite?.gotoAndStop?.($.facingDirection);
                        }
                    }
                }
                safe($.current).velocityX *= 0.8;
                safe($.current).velocityY *= 0.8;
            }
        };
        /**
         * The logic of one frame apart from the physics: prepareThingsUpdate, all things, the reflected shots, the end of the decoy, the
         * health bar of the boss. The loop over `reflectedShots` creates only the last reflected shot, because `createThing()` empties
         * that list; the others are lost.
         */
        $.runGameLogic = function runGameLogic(): void {
            let otherScope: any = $;
            $.tmp2 = 0;
            $.tmp3 = $.roomFrame % 3;
            if ($.tmp3 == 0) {
                $.tmp1 = 0.45;
            } else if ($.tmp3 == 1) {
                $.tmp1 = 1;
            } else {
                $.tmp1 = 1.85;
            }
            if ($.blackBloodMode == 2) {
                if ($.tmp1 == 1) {
                    $.tmp2 = 30;
                }
                $.tmp1 *= 0.7;
                $.tmp1 -= 0.5;
            }
            $.enemyShotColor = new flash.geom.ColorTransform();
            safe($.enemyShotColor).redMultiplier = $.tmp1;
            safe($.enemyShotColor).greenMultiplier = $.tmp1;
            safe($.enemyShotColor).blueMultiplier = $.tmp1;
            safe($.enemyShotColor).redOffset = $.tmp2;
            safe($.enemyShotColor).greenOffset = $.tmp2;
            safe($.enemyShotColor).blueOffset = $.tmp2;
            $.creepColor = new flash.geom.ColorTransform();
            if ($.roomFrame % 2 == 0) {
                $.tmp3 = $.roomFrame % 6 / 2;
                if ($.tmp3 == 0) {
                    $.tmp1 = 0.45;
                } else if ($.tmp3 == 1) {
                    $.tmp1 = 1;
                } else {
                    $.tmp1 = 1.85;
                }
                $.tmp1 = $.tmp1 * 0.2 + 0.85;
                if ($.blackBloodMode == 2) {
                    $.tmp1 = 1;
                }
                safe($.creepColor).redMultiplier = $.tmp1;
                safe($.creepColor).greenMultiplier = $.tmp1;
                safe($.creepColor).blueMultiplier = $.tmp1;
                safe($.creepColor).redOffset = $.tmp2;
                safe($.creepColor).greenOffset = $.tmp2;
                safe($.creepColor).blueOffset = $.tmp2;
            }
            let loc2 = new flash.geom.Transform($.creepLayer);
            safe(loc2).colorTransform = $.creepColor;
            $.wormSegmentCount = $.momPartCount = $.chubSegmentCount = 0;
            if ($.roomFrame % 3 == 0) {
                for ($.index of keys($.tileValues)) {
                    if ($.tileValues?.[$.index] > 0 && $.tileValues?.[$.index] < 0.99) {
                        safe($.tileValues)[$.index] -= 0.1;
                        if ($.tileValues?.[$.index] < 0) {
                            safe($.tileValues)[$.index] = 0;
                        }
                    }
                }
            }
            if ($.roomFrame > 10) {
                safe(_root.roomPickups)[_root.currentRoom] = [];
            }
            $.lastEnemyCount = $.enemyCount;
            $.enemyCount = 0;
            if ($.roomFrame > 10) {
                safe(_root.mapPickupIcons)[_root.currentRoom] = 0;
            }
            $.lastFollower = $.player;
            $.shootingFamiliars = [];
            $.orbitalCount = 0;
            if ($.bombRainTimer-- > 0) {
                if ($.bombRainTimer % 5 == 0) {
                    otherScope.other = $.spawnAtFreeSpot(320, 280, random(300), Kind.BombPickup);
                    safe(otherScope.other).subtype = 3;
                }
            }
            if ($.mustClearTiles) {
                for ($.j of keys($.tileValues)) {
                    if ($.damageTile($.j)) {
                        $.damageTile($.j);
                        $.damageTile($.j);
                        $.damageTile($.j);
                        $.damageTile($.j);
                    }
                }
                $.mustClearTiles = false;
            }
            if ($.bossDeathTimer-- > 0) {
                if (_root.floorNumber == 6) {
                    $.tmp1 = Math.max(0, 1 - Math.abs($.bossDeathTimer - 50) / 40);
                    $.tmp2 = 1 - $.tmp1;
                    $.tmp3 = 150 * $.tmp1;
                    $.setTint(_root, $.tmp2, $.tmp2, $.tmp2, $.tmp3, 0, 0);
                    if ($.bossDeathTimer == 50 && !_root.unlocks?.[Unlock.TheWomb]) {
                        safe(_root.unlocks)[Unlock.TheWomb] = true;
                        safe(_root.unlocks)[Unlock.Harbingers] = true;
                        safe(_root.unlocks)[Unlock.CubeOfMeat] = true;
                        $.setTint(_root, 1, 1, 1, 0, 0, 0);
                        _root.roomLayouts = undefined;
                        $.leaveRoom();
                        _root.exitDoor = undefined;
                        _root.gotoAndStop(9);
                        if (gone($)) return;
                    }
                }
                while (random(2) != 0) {
                    $.tmp10 = random(15) + 2;
                    $.vectorX = $.getRandomVectorPart($.tmp10);
                    $.vectorY = $.getRandomVectorPart($.tmp10);
                    otherScope.other = $.createThing(320 - $.vectorX * 100, 280 - $.vectorY * 100, 0, $.vectorX, $.vectorY, 0, Kind.Gib);
                    safe(otherScope.other?.sprite)._xscale = safe(otherScope.other?.sprite)._yscale = 140 + random(80);
                    safe(otherScope.other).md -= random(20);
                    safe(otherScope.other).fallAcceleration += 0.5;
                }
            }
            $.previousBossBarCount = $.bossBarCount;
            $.bossBarCount = 0;
            $.bossHealthFraction = 0;
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if ($.current?.isLivingBoss && $.current?.isEnding) {
                    safe($.current).isLivingBoss = false;
                    $.bossesLeft--;
                    if ($.bossesLeft == 0 && !$.bossHeartDropped) {
                        $.bossHeartDropped = true;
                        $.tmp0 = 5.01;
                        if ($.current?.kind == Kind.Mom || $.current?.kind == Kind.MomsHeart) {
                            $.tmp1 = 320;
                            $.tmp2 = 280;
                        } else {
                            $.tmp1 = $.current?.positionX;
                            $.tmp2 = $.current?.positionY;
                        }
                        if (eq(_root.bossRoom, _root.currentRoom)) {
                            const arg1 = $.tmp0;
                            const arg2 = $.getRandomVectorPart(7);
                            const arg3 = $.getRandomVectorPart(7);
                            $.createThing($.tmp1, $.tmp2, 0, arg3, arg2, 0, arg1);
                            if (_root.saveFile?.data?.wins < 6) {
                                const arg4 = $.tmp0;
                                const arg5 = $.getRandomVectorPart(7);
                                const arg6 = $.getRandomVectorPart(7);
                                $.createThing($.tmp1, $.tmp2, 0, arg6, arg5, 0, arg4);
                            }
                        }
                        if ($.roomBossVariant) {
                            const arg7 = $.getRandomVectorPart(7);
                            const arg8 = $.getRandomVectorPart(7);
                            otherScope.other = $.createThing($.tmp1, $.tmp2, 0, arg8, arg7, 0, Kind.HeartPickup);
                            if ($.roomBossVariant == 4 || $.roomBossVariant == 7) {
                                safe(otherScope.other).subtype = 3;
                            }
                        }
                    }
                }
            }
            $.bossesLeft = 0;
            $.lastBabyType = -1;
            $.startProfiling(1);
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if (($.healthByKind?.[$.current?.kind] / $.healthFactor > 199 && $.current?.kind != Kind.Scolex && $.current?.satanPhase != 5 || $.current?.kind == Kind.LarryJr || $.current?.kind == Kind.Monstro || $.current?.kind == Kind.Gemini || $.current?.kind == Kind.HeadlessHorseman || $.current?.kind == Kind.HorsemanHead || $.current?.miniBossLevel || $.current?.wormSegment == 6 || $.current?.kind == Kind.DukeOfFlies || !($.current?.kind < 71) && !($.current?.kind > 77)) && !$.current?.isEnding && !$.current?.isScythe && !$.current?.isHorse && !$.current?.weapon && !$.momsHeart || eq($.current, $.momsHeart)) {
                    $.bossesLeft++;
                    safe($.current).isBoss = safe($.current).isLivingBoss = !$.current?.miniBossLevel;
                    if ($.current?.hp > $.current?.maxHp) {
                        safe($.current).maxHp = $.current?.hp;
                    }
                    $.bossHealthFraction += $.current?.hp / $.current?.maxHp;
                    $.bossBarCount++;
                    $.tmp1 = 0;
                    if ($.current?.kind == Kind.Blastocyst) {
                        $.tmp1 = 10;
                    }
                    if ($.current?.kind == Kind.BlastocystMedium) {
                        $.tmp1 = 4;
                    }
                    if ($.current?.kind == Kind.BlastocystSmall) {
                        $.tmp1 = 1;
                    }
                    if ($.current?.kind == Kind.Fistula) {
                        $.tmp1 = 12;
                    }
                    if ($.current?.kind == Kind.FistulaMedium) {
                        $.tmp1 = 2;
                    }
                    $.bossHealthFraction += $.tmp1;
                    $.bossBarCount += $.tmp1;
                    $.bossesLeft += $.tmp1;
                    safe($.current).hasHealthBar = true;
                    $.isMiniBossBar = !!($.current?.miniBossLevel || !eq(_root.currentRoom, _root.bossRoom) && _root.currentRoom != RoomCell.DevilOrAngel);
                }
                if (($.current?.hasFlyMovement || $.current?.kind == Kind.BoomFly && !$.current?.altState) && !$.current?.isEnding) {
                    $.flyCount++;
                }
                if ($.current?.splatterPending) {
                    $.burstThing?.();
                    safe($.current).splatterPending = false;
                }
                if (($.current?.kind == Kind.Sucker || $.current?.kind == Kind.Maw && $.current?.variant == 2) && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    $.shootCross($.current?.positionX, $.current?.positionY, 8);
                }
                if ($.current?.kind == Kind.TheFallen && $.current?.variant == 2) {
                    if ($.current?.isEnding) {
                        safe($.current).variant = 0;
                        safe(_root.unlocks)[Unlock.GiftFromKrampus] = true;
                        $.tmp0 = 5.1132;
                        $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, $.tmp0);
                    }
                }
                if ($.current?.miniBossLevel) {
                    if (!$.versusTextShown) {
                        $.versusTextShown = true;
                        $.tmp4 = ["Isaac", "Magdalena", "Cain", "Judas", "XXX", "Eve"];
                        $.tmp1 = ["Sloth", "Lust", "Wrath", "Gluttony", "Greed", "Envy", "Pride", "Krampus"];
                        $.tmp0 = $.current?.kind - 46;
                        $.showTitle($.tmp4?.[_root.character] + " vs " + $.tmp1?.[$.tmp0]);
                    }
                    if ($.current?.isEnding && $.previousBossBarCount == 0 && !$.miniBossRewardGiven) {
                        $.miniBossRewardGiven = true;
                        safe($.current).miniBossLevel = false;
                        $.tmp1 = [5.3, 42, 5.07, 13, 5.04, 37, 5.01, 15, 5.02, 64, 5.04, 49, 5.3, 65];
                        $.tmp0 = $.current?.kind - 46;
                        safe(_root.defeatedMiniBosses)[$.tmp0] = true;
                        if (_root.defeatedMiniBosses?.[0] && _root.defeatedMiniBosses?.[1] && _root.defeatedMiniBosses?.[2] && _root.defeatedMiniBosses?.[3] && _root.defeatedMiniBosses?.[4] && _root.defeatedMiniBosses?.[5] && _root.defeatedMiniBosses?.[6]) {
                            safe(_root.unlocks)[Unlock.BookOfSins] = true;
                        }
                        $.tmp0 *= 2;
                        $.tmp2 = false;
                        if (random(4) == 0) {
                            $.tmp2 = true;
                        }
                        if ($.tmp2 && !_root.itemCounts?.[$.tmp1?.[$.tmp0 + 1]]) {
                            $.tmp0 = $.tmp1?.[$.tmp0 + 1];
                            $.tmp0 = 5.1 + $.tmp0 / 10000;
                        } else {
                            $.tmp0 = $.tmp1?.[$.tmp0];
                        }
                        if ($.tmp0 == 5.04 && $.current?.kind == Kind.Envy) {
                            otherScope.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, $.tmp0);
                            safe(otherScope.other).subtype = 3;
                        } else if ($.tmp0 == 5.02) {
                            $.tmp3 = 4 + random(5);
                            for ($.j = 0; $.j < $.tmp3; $.j++) {
                                $.tmp4 = random(5) + 2;
                                const arg9 = $.tmp0;
                                const arg10 = $.getRandomVectorPart($.tmp4);
                                const arg11 = $.getRandomVectorPart($.tmp4);
                                $.createThing($.current?.positionX, $.current?.positionY, 0, arg11, arg10, 0, arg9);
                            }
                        } else if ($.tmp0 == 5.01 || $.tmp0 == 5.04) {
                            $.tmp1 = $.getRandomVectorPart(5);
                            $.tmp2 = $.getRandomVectorPart();
                            $.createThing($.current?.positionX, $.current?.positionY, 0, $.tmp1, $.tmp2, 0, $.tmp0);
                            $.createThing($.current?.positionX, $.current?.positionY, 0, -$.tmp1, -$.tmp2, 0, $.tmp0);
                        } else {
                            $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, $.tmp0);
                        }
                    }
                } else if ($.current?.isChampion || $.current?.hasVariantDrop) {
                    if ($.current?.isEnding) {
                        safe($.current).isChampion = false;
                        safe($.current).hasVariantDrop = false;
                        $.tmp1 = Math.random();
                        if ($.tmp1 < 0.4) {
                            $.tmp0 = 5.02;
                        } else if ($.tmp1 < 0.6) {
                            $.tmp0 = 5.01;
                        } else if ($.tmp1 < 0.76 - _root.floorNumber * 0.01) {
                            $.tmp0 = 5.03;
                        } else if ($.tmp1 < 0.8) {
                            if (random(2) == 0) {
                                $.tmp0 = 5.3;
                            } else {
                                $.tmp0 = 5.07;
                            }
                        } else if ($.tmp1 < 0.95) {
                            $.tmp0 = 5.04;
                        } else {
                            $.tmp0 = 5.05;
                        }
                        $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, $.tmp0);
                    }
                }
                if ($.current?.kind == Kind.Envy && !($.current?.splitLevel > 2) && $.current?.isEnding && !$.current?.deathEffectDone) {
                    $.previousBossBarCount++;
                    $.bossBarCount = 1;
                    safe($.current).deathEffectDone = true;
                    $.tmp1 = $.getRandomVectorPart(10);
                    $.tmp2 = $.getRandomVectorPart();
                    otherScope.other = [];
                    $.tmp3 = $.current?.kind;
                    const arg12 = $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2, 0, $.tmp1 * 0.4, $.tmp2 * 0.4, 0, $.tmp3);
                    otherScope.other?.push?.(arg12);
                    const arg13 = $.createThing($.current?.positionX - $.tmp1, $.current?.positionY - $.tmp2, 0, -$.tmp1 * 0.4, -$.tmp2 * 0.4, 0, $.tmp3);
                    otherScope.other?.push?.(arg13);
                    for ($.j of keys(otherScope.other)) {
                        safe(otherScope.other?.[$.j]).frame = -100;
                        safe(otherScope.other?.[$.j]).splitLevel = $.current?.splitLevel + 1;
                        safe(otherScope.other?.[$.j]).hp /= $.current?.splitLevel + 2;
                        otherScope.other?.[$.j]?.sprite?.gotoAndStop?.(5 + $.current?.splitLevel);
                    }
                }
                if ($.current?.kind == Kind.BlastocystSmall && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    otherScope.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.Embryo);
                    safe(otherScope.other).frame = -100;
                }
                if ($.current?.kind == Kind.FistulaSmall && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    $.tmp1 = 23;
                    if ($.current?.championType == 15) {
                        $.tmp1 = 25;
                    }
                    otherScope.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, $.tmp1);
                    _root.playSound("summonsound.wav", 80);
                    safe(otherScope.other).hp *= 0.75;
                }
                if (($.current?.kind == Kind.Fistula || $.current?.kind == Kind.FistulaMedium) && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    $.tmp1 = $.getRandomVectorPart(20);
                    $.tmp2 = $.getRandomVectorPart();
                    otherScope.other = [];
                    $.tmp3 = $.current?.kind + 1;
                    const arg14 = $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2, 0, $.tmp1 * 0.2, $.tmp2 * 0.2, 0, $.tmp3);
                    otherScope.other?.push?.(arg14);
                    const arg15 = $.createThing($.current?.positionX - $.tmp1, $.current?.positionY - $.tmp2, 0, -$.tmp1 * 0.2, -$.tmp2 * 0.2, 0, $.tmp3);
                    otherScope.other?.push?.(arg15);
                    if ($.current?.kind == Kind.Fistula) {
                        if ($.current?.championType == 15) {
                            const arg16 = $.createThing($.current?.positionX + $.tmp2, $.current?.positionY - $.tmp1, 0, 0, 0, 0, $.tmp3);
                            otherScope.other?.push?.(arg16);
                        } else {
                            const arg17 = $.createThing($.current?.positionX + $.tmp2, $.current?.positionY - $.tmp1, 0, $.tmp2 * 0.2, -$.tmp1 * 0.2, 0, $.tmp3);
                            otherScope.other?.push?.(arg17);
                            const arg18 = $.createThing($.current?.positionX - $.tmp2, $.current?.positionY + $.tmp1, 0, -$.tmp2 * 0.2, $.tmp1 * 0.2, 0, $.tmp3);
                            otherScope.other?.push?.(arg18);
                        }
                    }
                    for ($.j of keys(otherScope.other)) {
                        safe(otherScope.other?.[$.j]).frame = -100;
                        otherScope.other?.[$.j]?.sprite?.gotoAndStop?.(2 + ($.tmp3 - 71) * 3);
                    }
                }
                if ($.current?.kind == Kind.Membrain && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    $.tmp1 = $.getRandomVectorPart(10);
                    $.tmp2 = $.getRandomVectorPart();
                    $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2, 0, 0, 0, 0, Kind.Brain);
                    $.createThing($.current?.positionX - $.tmp1, $.current?.positionY - $.tmp2, 0, 0, 0, 0, Kind.Brain);
                }
                if ($.current?.kind == Kind.Gemini && $.bossVariant && !$.current?.deathEffectDone && $.current?.isEnding) {
                    safe($.current).deathEffectDone = true;
                    $.shootCross($.current?.positionX, $.current?.positionY, 10, true);
                }
                if ($.current?.kind == Kind.Moter && !$.current?.deathEffectDone && $.current?.isEnding && $.current?.hp > -20) {
                    safe($.current).deathEffectDone = true;
                    $.tmp1 = $.player?.positionY - $.current?.positionY;
                    $.tmp2 = $.current?.positionX - $.player?.positionX;
                    $.distance = $.getVectorLength($.tmp1, $.tmp2);
                    if ($.distance > 0) {
                        $.distance = 10 / $.distance;
                        $.tmp1 *= $.distance;
                        $.tmp2 *= $.distance;
                    } else {
                        $.tmp1 = $.getRandomVectorPart(10);
                        $.tmp2 = $.getRandomVectorPart(10);
                    }
                    otherScope.other = $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2, 0, $.tmp1, $.tmp2, 0, Kind.AttackFly);
                    $.third = $.createThing($.current?.positionX - $.tmp1, $.current?.positionY - $.tmp2, 0, -$.tmp1, -$.tmp2, 0, Kind.AttackFly);
                    safe(otherScope.other).frame = -10;
                    safe($.third).frame = -10;
                }
                if ($.current?.kind == Kind.Tear && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    if ($.itemCounts?.[Item.TheParasite] && !$.current?.babyKind) {
                        if (!($.nextSplitFrame > $.roomFrame)) {
                            $.nextSplitFrame = $.roomFrame + 5;
                            $.vectorX = $.current?.driftY;
                            $.vectorY = -$.current?.driftX;
                            $.distance = $.getVectorLength($.vectorX, $.vectorY);
                            $.tmp1 = $.current?.positionX;
                            $.tmp2 = $.current?.positionY;
                            if ($.blocksShot($.tmp1, $.tmp2)) {
                                safe($.current).positionX = $.tmp1 = $.current?.aimX;
                                safe($.current).positionY = $.tmp2 = $.current?.aimY;
                            }
                            if ($.distance > 0) {
                                $.distance = 8.5 / $.distance;
                                $.vectorX *= $.distance;
                                $.vectorY *= $.distance;
                                otherScope.other = $.createThing($.tmp1, $.tmp2, 0, $.vectorX, $.vectorY, 0, Kind.Tear);
                                $.third = $.createThing($.tmp1, $.tmp2, 0, -$.vectorX, -$.vectorY, 0, Kind.Tear);
                                safe(otherScope.other).deathEffectDone = true;
                                safe($.third).deathEffectDone = true;
                                safe(otherScope.other).isTangible = false;
                                safe($.third).isTangible = false;
                                safe($.third).heightOffset = $.current?.heightOffset;
                                safe(otherScope.other).heightOffset = $.current?.heightOffset;
                                safe($.third).fallSpeed = 1.2;
                                safe(otherScope.other).fallSpeed = 1.2;
                                safe($.third?.sprite)._xscale = safe(otherScope.other?.sprite)._xscale = $.current?.sprite?._xscale;
                                safe($.third?.sprite)._yscale = safe(otherScope.other?.sprite)._yscale = $.current?.sprite?._yscale;
                                safe($.third).damage = safe(otherScope.other).damage = $.current?.damage;
                                if ($.itemCounts?.[Item.ALumpOfCoal]) {
                                    safe($.third).growTimer = safe(otherScope.other).growTimer = $.current?.growTimer;
                                }
                            }
                        }
                    }
                } else if ($.current?.kind == Kind.Tear && !$.current?.isEnding) {
                    safe($.current).driftX = $.current?.velocityX;
                    safe($.current).driftY = $.current?.velocityY;
                    safe($.current).aimX = $.current?.positionX;
                    safe($.current).aimY = $.current?.positionY;
                }
                if ($.current?.kind == Kind.BoomFly && $.current?.variant == 2 && !$.current?.deathEffectDone && $.current?.isEnding) {
                    safe($.current).deathEffectDone = true;
                    $.shootRing($.current?.positionX, $.current?.positionY, 8, 6);
                }
                if (($.current?.kind == Kind.Mulligan || $.current?.kind == Kind.Hive || $.current?.kind == Kind.DukeOfFlies) && $.current?.isEnding && !$.current?.deathEffectDone) {
                    safe($.current).deathEffectDone = true;
                    if ($.current?.variant == 2) {
                        $.shootCross($.current?.positionX, $.current?.positionY, 8, 2);
                        otherScope.other = $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, Kind.BombPickup);
                        safe(otherScope.other).subtype = 3;
                    } else if ($.current?.hp > -20) {
                        $.releaseFlies();
                    }
                }
                if ($.current?.freezeTimer > 0) {
                    safe($.current).freezeTimer--;
                    safe($.current).isTimeAffected = true;
                } else if ($.current?.freezeTimer < 1) {
                    safe($.current).isTimeAffected = false;
                }
                if ($.current?.poisonTimer > 0) {
                    safe($.current).poisonTimer--;
                    if ($.current?.poisonTimer % 20 == 1) {
                        $.hurtThing($.current, $.current?.poisonDamage);
                    }
                }
                if ($.current?.tintEndFrame < $.roomFrame) {
                    $.updateTint($.current);
                }
                if (!($.current?.kind > 9)) {
                    if (!$.current?.isEnding) {
                        switch ($.current?.kind) {
                            case Kind.Familiar:
                                $.updateFamiliar();
                                break;
                            case Kind.Tear:
                                if ($.current?.frame + 2 < $.roomFrame) {
                                    safe($.current).isTangible = true;
                                }
                                if ($.itemCounts?.[Item.MyReflection] && !$.current?.babyKind) {
                                    otherScope.other = $.player;
                                    $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY, 500);
                                    $.distance = 0.6 / $.distance;
                                    safe($.current).velocityX -= $.vectorX * $.distance;
                                    safe($.current).velocityY -= $.vectorY * $.distance;
                                    safe($.current).velocityX *= 0.98;
                                    safe($.current).velocityY *= 0.98;
                                    safe($.current).fallAcceleration = -0.045;
                                }
                                if ($.itemCounts?.[Item.ALumpOfCoal] && !$.current?.babyKind && !$.itemCounts?.[Item.MomsKnife]) {
                                    if (safe($.current).growTimer++ < 150) {
                                        safe($.current).damage += 0.14;
                                        safe($.current?.sprite)._xscale += 1;
                                        safe($.current?.sprite)._yscale += 1;
                                        _root.debugText = $.current?.damage;
                                    }
                                }
                                if ($.itemCounts?.[Item.SpoonBender] && !$.current?.babyKind || $.current?.babyKind == 4) {
                                    if ($.current?.linked == undefined || $.current?.linked?.isEnding || !($.current?.linked?.positionX > 0)) {
                                        if (($.roomFrame + $.current?.index) % 9 == 0) {
                                            $.tmp1 = $.current?.positionX + $.current?.velocityX * 5;
                                            $.tmp2 = $.current?.positionY + $.current?.velocityY * 5;
                                            $.reach = 100;
                                            for ($.i of keys($.things)) {
                                                otherScope.other = $.things?.[$.i];
                                                if (otherScope.other?.kind > 9 && !otherScope.other?.isEnding && !$.current?.alreadyHit?.[otherScope.other?.index]) {
                                                    if ($.distance = $.getDistanceWithin($.tmp1, $.tmp2, otherScope.other?.positionX, otherScope.other?.positionY, $.reach)) {
                                                        if (!(otherScope.other?.page < 3) && (!eq(otherScope.other, $.momsHeart) || otherScope.other?.isTangible)) {
                                                            $.reach = $.distance;
                                                            safe($.current).linked = otherScope.other;
                                                        }
                                                    }
                                                }
                                            }
                                            if ($.current?.linked != undefined) {
                                                otherScope.other = $.current?.linked;
                                                if ($.isThinLineClear($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY)) {
                                                    safe($.current).isHunting = true;
                                                }
                                            }
                                        }
                                    } else if ($.current?.linked != undefined) {
                                        otherScope.other = $.current?.linked;
                                        if (($.roomFrame + $.current?.index) % 5 == 0) {
                                            if ($.isThinLineClear($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY)) {
                                                safe($.current).isHunting = true;
                                            }
                                        }
                                        if (otherScope.other?.isEnding || $.current?.alreadyHit?.[$.current?.linked?.index]) {
                                            safe($.current).linked = undefined;
                                            safe($.current).isHunting = false;
                                        } else if ($.current?.isHunting && random(2) == 0) {
                                            $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY, 100);
                                            if ($.distance > 0) {
                                                $.distance = 2 / $.distance;
                                                safe($.current).velocityX -= $.vectorX * $.distance;
                                                safe($.current).velocityY -= $.vectorY * $.distance;
                                                safe($.current).velocityX *= 0.85;
                                                safe($.current).velocityY *= 0.85;
                                            }
                                        }
                                    }
                                }
                                if ($.itemCounts?.[Item.WiggleWorm] && $.current?.linked == undefined && !$.current?.babyKind) {
                                    $.getTilePosition($.getTileAt($.current?.positionX, $.current?.positionY));
                                    safe($.current).nuts *= 0.5;
                                    if ($.current?.direction) {
                                        safe($.current).nuts += Math.abs($.current?.velocityX) * 0.02;
                                        safe($.current).velocityX /= 0.8 + $.current?.nuts;
                                        safe($.current).velocityX += ($.vectorX - $.current?.positionX) * 0.3;
                                    } else {
                                        safe($.current).nuts += Math.abs($.current?.velocityY) * 0.02;
                                        safe($.current).velocityY /= 0.8 + $.current?.nuts;
                                        safe($.current).velocityY += ($.vectorY - $.current?.positionY) * 0.3;
                                    }
                                }
                            case Kind.EnemyShot:
                                if ($.current?.kind == Kind.EnemyShot && (!$.current?.carriedBomb || $.blackBloodMode == 2) && $.current?.shooterKind != Kind.Peep) {
                                    loc2 = new flash.geom.Transform($.current);
                                    safe(loc2).colorTransform = $.enemyShotColor;
                                }
                                if (random(16) == 0) {
                                    $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() * 0.3 + 0.1);
                                }
                            case Kind.Gib:
                                if (random(3) == 0 && $.current?.kind == Kind.Gib) {
                                    $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), (Math.random() * 0.3 + 0.1) * $.current?.sprite?._xscale / 100);
                                }
                            case Kind.Rubble:
                                if (!$.current?.isKnife) {
                                    safe($.current).fallSpeed *= 0.9;
                                    safe($.current).fallSpeed += 0.1;
                                    if ($.current?.fallAcceleration) {
                                        safe($.current).fallSpeed += $.current?.fallAcceleration;
                                    }
                                    safe($.current).heightOffset += $.current?.fallSpeed;
                                    safe($.current?.sprite)._y = $.current?.heightOffset;
                                    if ($.current?.heightOffset > -5) {
                                        if ($.current?.kind == Kind.Tear) {
                                            safe($.current).deathEffectDone = true;
                                        }
                                        if (($.current?.kind == Kind.Gib || $.current?.kind == Kind.Rubble) && !$.blocksWalker($.current?.positionX, $.current?.positionY)) {
                                            $.drawMatrix = new flash.geom.Matrix();
                                            $.drawMatrix?.translate?.($.current?.positionX, $.current?.positionY);
                                            $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                                            if ($.current?.tint) {
                                                $.gibsBitmap?.draw?.($.current, $.drawMatrix, $.current?.tint);
                                            } else if ($.current?.kind == Kind.Gib) {
                                                $.gibsBitmap?.draw?.($.current, $.drawMatrix, $.stainColor);
                                            } else {
                                                $.gibsBitmap?.draw?.($.current, $.drawMatrix);
                                            }
                                            safe($.current)._visible = false;
                                        }
                                        if (random(2) == 0) {
                                            _root.playSound("splatter0" + random(3) + ".wav");
                                        }
                                        $.current?.sprite?.gotoAndStop?.("groundhit");
                                        safe($.current).isEnding = true;
                                    }
                                }
                                if ($.current?.kind == Kind.EnemyShot) {
                                    if (!(safe($.current).heightCheckDelay-- > 0)) {
                                        if ($.current?.heightOffset < -50) {
                                            safe($.current).isTangible = false;
                                            safe($.current).ignoresWalls = true;
                                        } else {
                                            safe($.current).ignoresWalls = false;
                                            safe($.current).isTangible = true;
                                        }
                                    }
                                }
                                break;
                            case Kind.Pickup:
                                if ($.current?.sprite?.sprite?.sprite?._currentframe == 25 && $.current?.sprite?.sprite?._currentframe == 3 && $.roomFrame > 35) {
                                    switch ($.current?.sprite?._currentframe) {
                                        case 1:
                                            _root.playSound("Meat_Feet_slow0.wav");
                                            break;
                                        case 2:
                                            if ($.current?.subtype == 1) {
                                                _root.playSound("pennydrop.mp");
                                            } else {
                                                _root.playSound("nickeldrop.mp");
                                            }
                                            break;
                                        case 3:
                                            _root.playSound("Key_drop0.wav");
                                            break;
                                        case 7:
                                            if ($.current?.subtype < 7) {
                                                _root.playSound("Fetus_Jump_" + random(2) + ".wav");
                                            } else {
                                                _root.playSound("scamper" + random(2) + ".wav");
                                            }
                                    }
                                }
                                if ($.roomFrame % 30 == 0) {
                                    if ($.current?.sprite?._currentframe == 8) {
                                        for ($.k of keys($.things)) {
                                            otherScope.other = $.things?.[$.k];
                                            if (!eq($.current, otherScope.other) && otherScope.other?.kind == Kind.Pickup && otherScope.other?.sprite?._currentframe < 8) {
                                                if ($.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY, 40)) {
                                                    if ($.getVectorLength(otherScope.other?.velocityX, otherScope.other?.velocityY) < 0.2) {
                                                        if ($.distance == 0) {
                                                            $.vectorX = $.getRandomVectorPart(1);
                                                            $.vectorY = $.getRandomVectorPart(1);
                                                            $.distance = 1;
                                                        }
                                                        $.distance = 2 / $.distance;
                                                        safe(otherScope.other).velocityX -= $.vectorX * $.distance;
                                                        safe(otherScope.other).velocityY -= $.vectorY * $.distance;
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                if ($.current?.subtype == 10 && $.current?.sprite?._currentframe == 8) {
                                    safe($.current).velocityX = 0;
                                    safe($.current).velocityY = 0;
                                }
                                if ($.current?.sprite?._currentframe == 15) {
                                    if ($.itemCounts?.[Item.SteamSale] && ($.current?.sprite?.sprite?._currentframe < 5 || $.current?.sprite?.sprite?._currentframe == 12 || $.current?.sprite?.sprite?._currentframe == 13)) {
                                        $.tmp1 = $.current?.sprite?.sprite?.sprite?._currentframe;
                                        $.current?.sprite?.sprite?.gotoAndStop?.($.current?.sprite?.sprite?._currentframe + 4);
                                        $.current?.sprite?.sprite?.sprite?.gotoAndStop?.($.tmp1);
                                    }
                                }
                                if ($.current?.isInUse) {
                                    if ($.current?.sprite?.sprite?._currentframe == 2 && $.current?.sprite?.sprite?.sprite?._currentframe == 17) {
                                        _root.playSound("slot touched.wav");
                                    }
                                    if ($.current?.sprite?.sprite?._currentframe == 42 && $.current?.sprite?.sprite?.sprite?._currentframe == 35) {
                                        _root.playSound("shellgame" + random(2) + ".wav");
                                    }
                                    if ($.current?.sprite?.sprite?._currentframe == 42 && $.current?.sprite?.sprite?.sprite?._currentframe == 35) {
                                        _root.playSound("shellgame" + random(2) + ".wav");
                                    }
                                    if (!($.current?.sprite?.sprite?._currentframe < 42) && $.current?.sprite?.sprite?.sprite?._currentframe == 65) {
                                        _root.playSound("shell game.wav");
                                    }
                                    if ($.current?.sprite?.sprite?._currentframe == 40 && $.current?.sprite?.sprite?.sprite?._currentframe == 20) {
                                        _root.playSound("bum shoot off.wav");
                                    }
                                    $.tmp1 = $.playNextFrame($.current?.sprite?.sprite?.sprite, true);
                                    if ($.current?.sprite?.sprite?._currentframe == 42) {
                                        $.current?.sprite?.sprite?.sprite?.item?.gotoAndStop?.($.current?.shellPrize + 1);
                                    }
                                    if ($.tmp1 == 43 || $.tmp1 == 44 || $.tmp1 == 45) {
                                        safe($.current).isInUse = false;
                                    } else if ($.tmp1 == 42) {
                                        $.machineBusyUntil = $.roomFrame + 50;
                                        safe($.current).wtf = false;
                                    } else if ($.tmp1 == 37) {
                                        if (safe($.current).subtype++ > random(2) + random(4) + random(4)) {
                                            if ($.itemCounts?.[Item.LuckyFoot]) {
                                                safe($.current).subtype++;
                                            }
                                            safe($.current).subtype = 2 + random(2);
                                            $.current?.sprite?.sprite?.gotoAndStop?.(38);
                                        } else {
                                            $.current?.sprite?.sprite?.gotoAndStop?.(36);
                                            safe($.current).isInUse = false;
                                        }
                                        safe($.current).subtype = Math.min(9, $.current?.subtype);
                                        safe($.current).wtf = false;
                                    } else if ($.tmp1 == 2) {
                                        if (random(50) == 0 && $.openingContainer == undefined) {
                                            $.openingContainer = $.current;
                                            $.current?.sprite?.sprite?.gotoAndStop?.(30);
                                            safe($.current).isInUse = false;
                                            safe($.current).isBroken = true;
                                            _root.playSound("boss1_explosions" + random(3) + ".wav", 80);
                                        } else {
                                            // BUG OF THE ORIGINAL: 42, Bob's Rotten Head, instead of 46, the Lucky Foot. The other lines of
                                            // the machines have it right. Effect: Bob's Rotten Head brings luck at the slot machine, and
                                            // the Lucky Foot does nothing there.
                                            if ($.itemCounts?.[settings.questionableFixes ? Item.LuckyFoot : Item.BobsRottenHead]) {
                                                $.current?.sprite?.sprite?.gotoAndStop?.(3 + random(15));
                                            } else {
                                                $.current?.sprite?.sprite?.gotoAndStop?.(3 + random(21));
                                            }
                                            if (!($.current?.sprite?.sprite?._currentframe < 9) && random(5) != 0) {
                                                $.current?.sprite?.sprite?.nextFrame?.();
                                            }
                                            if ($.current?.sprite?.sprite?._currentframe == 7 && random(3) == 0) {
                                                $.current?.sprite?.sprite?.gotoAndStop?.(10);
                                            }
                                            safe($.current).wtf = false;
                                        }
                                    } else if ($.tmp1 > 2 && !($.current?.subtype > 1)) {
                                        safe($.current).isInUse = false;
                                    }
                                    if ($.current?.sprite?.sprite?.sprite?._currentframe > 15 && $.current?.sprite?.sprite?._currentframe > 2 && !$.current?.wtf) {
                                        if ($.current?.subtype != 1 || $.current?.sprite?.sprite?.sprite?._currentframe > 36) {
                                            $.machineBusyUntil = $.roomFrame + 12;
                                            safe($.current).wtf = true;
                                            $.tmp1 = $.current?.sprite?.sprite?._currentframe;
                                            $.tmp2 = 0;
                                            $.tmp12 = 1;
                                            switch ($.tmp1) {
                                                case 43:
                                                case 44:
                                                case 45:
                                                    if (either(random(3) == 0, random(3) == 0 && $.itemCounts?.[Item.LuckyFoot])) {
                                                        $.tmp2 = 5.01 + $.current?.shellPrize * 0.01;
                                                        if ($.tmp2 == 5.02) {
                                                            $.tmp12 = 2 + random(2);
                                                        } else {
                                                            $.tmp12 = Math.max(random(3), 2);
                                                        }
                                                        if ($.current?.shellPrize == 5) {
                                                            $.tmp2 = 5.1009;
                                                        }
                                                    } else {
                                                        $.tmp2 = 18;
                                                        _root.playSound("boss2intro_errorbuzz.wav");
                                                    }
                                                    break;
                                                case 42:
                                                    break;
                                                case 38:
                                                    safe($.current).isInUse = false;
                                                    $.tmp2 = 5.1022 + random(5) * 0.0001;
                                                    if (random(2) == 0) {
                                                        if (random(3) == 0) {
                                                            $.tmp2 = 5;
                                                        } else {
                                                            $.tmp2 = 5.03 + random(2) * 0.01;
                                                        }
                                                    } else if (random(2) == 0) {
                                                        if (random(2) == 0) {
                                                            $.tmp2 = 5.1022 + random(5) * 0.0001;
                                                        } else {
                                                            $.tmp2 = 5.3;
                                                        }
                                                    } else {
                                                        $.tmp2 = 5.1;
                                                    }
                                                    $.current?.sprite?.sprite?.gotoAndStop?.(36);
                                                    break;
                                                case 33:
                                                    if (random(15) == 0) {
                                                        $.tmp2 = 5.1;
                                                        safe($.current).isFinished = true;
                                                        _root.playSound("boss1_explosions" + random(3) + ".wav", 80);
                                                    } else {
                                                        $.tmp2 = 5.02;
                                                        $.tmp12 = Math.max(1, random(3));
                                                        if ($.itemCounts?.[Item.PHD]) {
                                                            $.tmp12++;
                                                        }
                                                        _root.playSound("bloodbank spawn" + random(2) + ".wav", 90);
                                                    }
                                                    break;
                                                case 3:
                                                    if (random(3) == 0) {
                                                        safe(_root.itemCounts)[Item.HaloOfFlies] += 0.5;
                                                        safe($.itemCounts)[Item.HaloOfFlies] = _root.itemCounts?.[Item.HaloOfFlies];
                                                        $.showSubtitle("Pretty Fly");
                                                        $.showThumb();
                                                    } else {
                                                        $.tmp2 = 13;
                                                        $.showThumb(true);
                                                    }
                                                    break;
                                                case 4:
                                                    $.tmp2 = 5.04;
                                                    break;
                                                case 5:
                                                case 6:
                                                    $.tmp2 = 5;
                                                    break;
                                                case 10:
                                                case 11:
                                                case 12:
                                                    $.tmp2 = 5.02;
                                                    $.tmp12 = Math.max(1, random(3));
                                                    break;
                                                case 7:
                                                    $.tmp2 = 5.03;
                                                    break;
                                                case 8:
                                                    $.tmp2 = 5.07;
                                                    break;
                                                case 9:
                                                    $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, $.tmp1);
                                                    if ($.distance < $.tmp1) {
                                                        $.distance = ($.tmp1 - $.distance) / $.distance * 0.4;
                                                        safe($.player).velocityX -= $.vectorX * $.distance;
                                                        safe($.player).velocityY -= $.vectorY * $.distance;
                                                    }
                                                    $.tmp2 = 5.1;
                                                    safe($.current).isFinished = true;
                                                    _root.playSound("boss1_explosions" + random(3) + ".wav", 80);
                                                    break;
                                                case 37:
                                                    break;
                                                default:
                                                    $.showThumb(true);
                                            }
                                            if ($.tmp2 > 0) {
                                                if ($.tmp1 < 33) {
                                                    $.hasEmotionSound = false;
                                                }
                                                if ($.tmp2 < 7 && $.tmp1 != 33) {
                                                    $.showThumb();
                                                }
                                                $.hasEmotionSound = true;
                                                if ($.tmp1 < 33) {
                                                    _root.playSound("slotspawn" + random(3) + ".wav");
                                                }
                                                if (!($.tmp2 < 5.1) && $.current?.subtype > 1 && $.tmp2 < 5.3) {
                                                    $.beggarPrizePool = true;
                                                    $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY + 80, 0, $.tmp2);
                                                    safe($.current).isEmpty = true;
                                                    safe($.current).isEnding = true;
                                                    $.current?.sprite?.sprite?.gotoAndStop?.(40);
                                                } else {
                                                    for ($.i = 0; $.i < $.tmp12; $.i++) {
                                                        $.tmp13 = 0;
                                                        while ($.tmp13++ < 10) {
                                                            if (!($.tmp1 < 43) && !($.tmp1 > 45)) {
                                                                $.vectorY = 4 + $.getRandomVectorPart(2);
                                                                $.vectorX = ($.tmp1 - 44) * 4 + $.getRandomVectorPart(2);
                                                                $.tmp14 = $.vectorX * 5;
                                                                $.tmp15 = 5;
                                                            } else {
                                                                $.vectorX = $.getRandomVectorPart(5);
                                                                $.vectorY = $.getRandomVectorPart(5) * 0.2 + 3;
                                                                $.tmp14 = 0;
                                                                $.tmp15 = 0;
                                                            }
                                                            if ($.isThinLineClear($.current?.positionX + $.tmp14, $.current?.positionY + $.tmp15, $.current?.positionX + $.vectorX * 7, $.current?.positionY + $.vectorY * 7)) {
                                                                $.tmp13 = 1000;
                                                            }
                                                        }
                                                        otherScope = {other: $.createThing($.current?.positionX + $.tmp14, $.current?.positionY, 0, $.vectorX, $.vectorY, 0, $.tmp2)};
                                                        safe(otherScope.other).altState = 2;
                                                        if ($.tmp2 == 18) {
                                                            safe(otherScope.other).frame = -10;
                                                            safe(otherScope.other).positionX += $.vectorX * 4;
                                                        }
                                                        if ($.tmp2 == 5.1) {
                                                            if ($.current?.subtype == 1) {
                                                                safe(otherScope.other).item = Item.BloodBag;
                                                                safe(otherScope.other).altState = 3;
                                                            } else {
                                                                safe(otherScope.other).item = Item.ADollar;
                                                            }
                                                            safe(otherScope.other).frame -= 15;
                                                            otherScope.other?.sprite?.sprite?.gotoAndStop?.(44);
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                if ($.current?.altState) {
                                    if ($.current?.altState == 3) {
                                        $.current?.sprite?.sprite?.pedestal?.gotoAndStop?.(4);
                                    } else if ($.current?.altState == 2) {
                                        $.current?.sprite?.sprite?.pedestal?.gotoAndStop?.(3);
                                    } else {
                                        $.current?.sprite?.sprite?.pedestal?.gotoAndStop?.(2);
                                    }
                                }
                                if ($.roomFrame - $.current?.frame > 25) {
                                    safe($.current).isTangible = true;
                                }
                                if ($.current?.item > 0) {
                                    $.tmp1 = $.current?.item / 100;
                                } else {
                                    $.tmp1 = 0;
                                }
                                if ($.current?.sprite?._currentframe == 4) {
                                    if ($.current?.limitCounter == undefined) {
                                        safe($.current).limitCounter = 0;
                                    }
                                    if ($.current?.subtype == 3 && safe($.current).limitCounter++ > 60) {
                                        safe($.current).isFinished = true;
                                        otherScope.other = $.spawnExplosion($.current?.positionX, $.current?.positionY);
                                        safe(otherScope.other).subtype = 3;
                                    }
                                }
                                if ($.current?.sprite?._currentframe == 9) {
                                    safe($.current).nod = true;
                                    $.current?.swapDepths?.(300 + $.index);
                                    if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 50) && !$.current?.isOpen) {
                                        $.current?.sprite?.sprite?.gotoAndStop?.(1);
                                    } else {
                                        safe($.current).isOpen = true;
                                        if ($.current?.sprite?.sprite?._currentframe != 23) {
                                            $.current?.sprite?.sprite?.nextFrame?.();
                                        }
                                    }
                                } else if ($.current?.sprite?._currentframe == 10) {
                                    $.current?.sprite?.sprite?.nextFrame?.();
                                    $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.current?.item);
                                    if ($.current?.isEmpty) {
                                        $.current?.sprite?.sprite?.sprite?.gotoAndStop?.(21);
                                    }
                                } else if ($.current?.sprite?._currentframe == 15) {
                                    $.tmp1 = $.current?.sprite?.sprite?._currentframe / 10 + $.tmp1 / 100;
                                    $.current?.sprite?.sprite?.sprite?.gotoAndStop?.($.current?.item);
                                }
                                if ($.current?.subtype) {
                                    $.tmp1 += $.current?.subtype / 10000000;
                                }
                                $.tmp1 = $.current?.sprite?._currentframe + $.tmp1;
                                if (!$.current?.isEmpty || $.current?.isInUse) {
                                    _root.roomPickups?.[_root.currentRoom]?.push?.([$.tmp1, $.current?.positionX, $.current?.positionY]);
                                }
                                // BUG OF THE ORIGINAL: Misprint: `_curretnframe` instead of `_currentframe`. It is undefined and so never
                                // 7. Effect: This part of the condition is always true: cards, pills and trinkets, the pickups with frame
                                // 7, stop as soon as they are pushed, like chests, although they were to be left out.
                                // @ts-expect-error
                                if (!($.current?.sprite?._currentframe < 5) && (settings.questionableFixes ? $.current?.sprite?._currentframe : $.current?.sprite?._curretnframe) != 7) {
                                    safe($.current).velocityX *= 0.8;
                                    safe($.current).velocityY *= 0.8;
                                }
                                if (!($.current?.sprite?._currentframe < 8) && !$.current?.isBroken && ($.current?.sprite?._currentframe != 10 || !$.current?.altState)) {
                                    safe($.current).positionX = $.current?.aimX;
                                    safe($.current).positionY = $.current?.aimY;
                                }
                                safe($.current).velocityX *= 0.965;
                                safe($.current).velocityY *= 0.965;
                                if (!$.current?.isEmpty) {
                                    $.tmp1 = $.current?.sprite?._currentframe;
                                    if ($.tmp1 == 7) {
                                        if ($.current?.subtype < 7) {
                                            $.tmp1 = 8;
                                        }
                                    } else if ($.tmp1 == 8) {
                                        $.tmp1 = 9;
                                    } else if ($.tmp1 == 9) {
                                        $.tmp1 = 0;
                                    }
                                    $.tmp2 = _root.mapPickupIcons?.[_root.currentRoom];
                                    if ($.tmp1 == 1 && $.tmp2 < 5) {
                                        $.tmp2 = 0;
                                    }
                                    if ($.tmp2 == 1 && $.tmp1 < 5) {
                                        $.tmp1 = 0;
                                    }
                                    safe(_root.mapPickupIcons)[_root.currentRoom] = Math.max($.tmp2, $.tmp1);
                                }
                                break;
                            case Kind.Bomb:
                                if ($.itemCounts?.[Item.BobbyBomb] || $.itemCounts?.[Item.DrFetus] && $.itemCounts?.[Item.SpoonBender]) {
                                    if ($.current?.linked == undefined || $.current?.linked?.isEnding || !($.current?.linked?.positionX > 0)) {
                                        if ($.roomFrame % 3 == 0) {
                                            $.tmp1 = $.current?.positionX + $.current?.velocityX * 5;
                                            $.tmp2 = $.current?.positionY + $.current?.velocityY * 5;
                                            $.reach = 150;
                                            for ($.i of keys($.things)) {
                                                otherScope.other = $.things?.[$.i];
                                                if (otherScope.other?.kind > 9 && !otherScope.other?.isEnding && !$.current?.alreadyHit?.[otherScope.other?.index]) {
                                                    if ($.distance = $.getDistanceWithin($.tmp1, $.tmp2, otherScope.other?.positionX, otherScope.other?.positionY, $.reach)) {
                                                        $.reach = $.distance;
                                                        safe($.current).linked = otherScope.other;
                                                    }
                                                }
                                            }
                                            if ($.current?.linked != undefined) {
                                                otherScope.other = $.current?.linked;
                                                if ($.isThinLineClear($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY)) {
                                                    safe($.current).isHunting = true;
                                                }
                                            }
                                        }
                                    } else if ($.current?.linked != undefined) {
                                        otherScope.other = $.current?.linked;
                                        if (($.roomFrame + $.current?.index) % 5 == 0) {
                                            if ($.isThinLineClear($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY)) {
                                                safe($.current).isHunting = true;
                                            }
                                        }
                                        if (otherScope.other?.isEnding || $.current?.alreadyHit?.[$.current?.linked?.index]) {
                                            safe($.current).linked = undefined;
                                            safe($.current).isHunting = false;
                                        } else if ($.current?.isHunting) {
                                            $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY, 100);
                                            if ($.distance > 0) {
                                                $.distance = 0.5 / $.distance;
                                                safe($.current).velocityX -= $.vectorX * $.distance;
                                                safe($.current).velocityY -= $.vectorY * $.distance;
                                                safe($.current).velocityX *= 0.95;
                                                safe($.current).velocityY *= 0.95;
                                            }
                                        }
                                    }
                                }
                                if ($.current?.sprite?._currentframe == 1) {
                                    $.current?.sprite?.sprite?.nextFrame?.();
                                }
                                if ($.roomFrame - $.current?.frame > 30) {
                                    safe($.current).hitsOnlyPlayer = false;
                                }
                                if ($.roomFrame - $.current?.frame > 15) {
                                    safe($.current).isTangible = true;
                                }
                                if ($.roomFrame - $.current?.lastActionFrame > 3 && !$.current?.hasAllowedNextBomb) {
                                    safe($.current).hasAllowedNextBomb = true;
                                    $.isNextBombReady = true;
                                }
                                if (!$.current?.isEmpty) {
                                    _root.roomPickups?.[_root.currentRoom]?.push?.([-100, $.current?.positionX, $.current?.positionY]);
                                }
                                safe($.current).velocityX *= 0.95;
                                safe($.current).velocityY *= 0.95;
                                $.current?.sprite?.sprite?.p?.gotoAndStop?.($.current?.subtype);
                        }
                    }
                } else {
                    if ($.roomFrame - $.current?.frame < 10 && !$.current?.isEnding && $.current?.kind != Kind.Satan) {
                        $.current?.sprite?.gotoAndStop?.(4);
                    }
                    if ($.checkHazards($.current)) {
                        if (!($.roomFrame - $.current?.lastHazardHitFrame < 10)) {
                            safe($.current).lastHazardHitFrame = $.roomFrame;
                            $.hurtThing($.current, 8);
                        }
                    }
                    if ($.current?.kind != Kind.StoneGrimace && $.current?.kind != Kind.Poky && !$.current?.isEnding && $.current?.kind != Kind.Puddle && $.current?.kind != Kind.Crosshair && !$.current?.weapon) {
                        $.enemyCount++;
                    }
                    if ($.current?.sprite?._currentframe == 4 && !$.current?.actsWhileAppearing && !$.current?.isEnding) {
                        safe($.current).velocityX *= 0.45;
                        safe($.current).velocityY *= 0.45;
                        $.playNextFrame();
                        if ($.current?.kind == Kind.Gaper) {
                            if ($.current?.isHunting) {
                                $.current?.sprite?.sprite?.headPicture?.gotoAndStop?.(2);
                            }
                        }
                        if ($.current?.kind == Kind.Boil) {
                            $.tmp1 = $.current?.hp / $.healthByKind?.[$.current?.kind];
                            $.current?.sprite?.sprite?.headPicture?.sprite?.gotoAndStop?.(Math.max(1, 14 - Math.round($.tmp1 * 13)));
                        }
                        if ($.current?.kind == Kind.Gusher) {
                            if (!$.current?.isGusher) {
                                safe($.current?.sprite?.bb)._visible = false;
                                safe($.current?.sprite?.sprite?.bb)._visible = false;
                            }
                        }
                    }
                    if ($.current?.kind == Kind.Boil) {
                        safe($.current).positionX = $.current?.aimX;
                        safe($.current).positionY = $.current?.aimY;
                    }
                    if (($.current?.sprite?._currentframe != 4 || $.current?.actsWhileAppearing) && !$.current?.isEnding) {
                        if ($.freezeTimer > 0 || $.current?.freezeTimer > 0 || $.current?.kind < 4 && $.playerSlowTimer) {
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                            safe($.current).isTimeAffected = true;
                        } else if ($.current?.hasFlyMovement) {
                            switch ($.current?.kind) {
                                case Kind.Pooter:
                                    $.playNextFrame();
                                    if (!$.itemCounts?.[Item.Skatole]) {
                                        $.updateAimedAttack(200, 4);
                                    }
                                    if ($.current?.fire > 0) {
                                        safe($.current).velocityX *= 0.8;
                                        safe($.current).velocityY *= 0.8;
                                        safe($.current).driftX *= 0.7;
                                        safe($.current).driftY *= 0.7;
                                    }
                                case Kind.Moter:
                                case Kind.AttackFly:
                                    if ($.current?.orbitsDuke) {
                                        $.dukeFlyCount++;
                                        if ($.dukeOfFlies?.isEnding || $.dukeOfFlies?.releasesFlies) {
                                            safe($.current).orbitsDuke = false;
                                            if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.dukeOfFlies?.positionX, $.dukeOfFlies?.positionY, 260)) {
                                                $.tmp1 = 18 / $.distance;
                                                safe($.current).velocityX += $.vectorX * $.tmp1;
                                                safe($.current).velocityY += $.vectorY * $.tmp1;
                                            }
                                        } else if ($.roomFrame % 3 == 1) {
                                            if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.dukeOfFlies?.positionX, $.dukeOfFlies?.positionY, 260)) {
                                                $.tmp3 = $.dukeFlyDistance;
                                                $.tmp1 = $.clampMagnitude($.distance - $.tmp3, 5) / $.distance * 0.5;
                                                $.tmp2 = 0.2 / (2 + Math.abs($.tmp3 - $.distance));
                                                safe($.current).velocityX -= $.vectorX * $.tmp1;
                                                safe($.current).velocityY -= $.vectorY * $.tmp1;
                                                safe($.current).velocityX += $.vectorY * $.tmp2;
                                                safe($.current).velocityY -= $.vectorX * $.tmp2;
                                                safe($.current).velocityX += $.dukeOfFlies?.velocityX * 0.4;
                                                safe($.current).velocityY += $.dukeOfFlies?.velocityY * 0.4;
                                            }
                                        }
                                    }
                                case Kind.Fly:
                                case Kind.Sucker:
                                    safe($.current).passesThroughEnemies = $.roomFrame % 2 == 0;
                                    if ($.roomFrame % 3 == 0) {
                                        if ($.itemCounts?.[Item.Skatole] && $.current?.kind == Kind.AttackFly && !$.current?.orbitsDuke) {
                                            safe($.current).kind = Kind.Fly;
                                            $.attachPicture($.current, 13);
                                            safe($.current).ignoresWalls = true;
                                        }
                                        if ($.itemCounts?.[Item.Skatole] && $.current?.kind == Kind.Moter) {
                                            safe($.current).kind = Kind.Fly;
                                        }
                                        if (!$.current?.orbitsDuke) {
                                            if ($.current?.kind == Kind.AttackFly || $.current?.kind == Kind.Sucker || $.itemCounts?.[Item.Skatole] || $.current?.kind == Kind.Moter) {
                                                safe($.current).flyTargetCell = 1;
                                            } else {
                                                $.tmp1 = $.current?.positionX + $.getRandomVectorPart(Math.random() * Math.random() * 240);
                                                $.tmp2 = $.current?.positionY + $.getRandomVectorPart();
                                                $.tmp3 = $.getTileAt($.tmp1, $.tmp2);
                                                $.aux1 = $.tileValues?.[$.tmp3];
                                                if ($.aux1 > 1 && $.aux1 < 1.8) {
                                                    safe($.current).flyTargetCell = $.tmp3;
                                                }
                                            }
                                        }
                                    }
                                    if ($.current?.flyTargetCell > 0 && $.roomFrame % 2 == 0) {
                                        $.getTilePosition($.current?.flyTargetCell);
                                        $.aux1 = 30;
                                        if ($.current?.kind == Kind.AttackFly || $.current?.kind == Kind.Sucker || $.current?.kind == Kind.Moter || $.itemCounts?.[Item.Skatole]) {
                                            $.vectorX = $.player?.positionX;
                                            $.vectorY = $.player?.positionY;
                                            $.aux1 = 25;
                                        }
                                        if ($.current?.kind == Kind.Sucker || $.current?.sprite?._xscale > 110) {
                                            $.aux1 = 15;
                                        }
                                        $.vectorX = $.current?.positionX - $.vectorX;
                                        $.vectorY = ($.current?.positionY - $.vectorY) / 2;
                                        $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                        if ($.distance > $.aux1) {
                                            $.aux1 = Math.min(0.6, ($.distance - $.aux1) * 0.04) * 2;
                                        } else {
                                            if (random(1000) == 0) {
                                                if ($.damageTile($.current?.flyTargetCell)) {
                                                    safe($.current).kind = Kind.Pooter;
                                                    $.attachPicture($.current, 14);
                                                }
                                            }
                                            $.aux1 = 0;
                                        }
                                        $.distance = $.aux1 / $.distance;
                                        if ($.current?.kind != Kind.AttackFly && $.current?.kind != Kind.Sucker && $.current?.kind != Kind.Moter) {
                                            safe($.current).driftX *= 0.7;
                                            safe($.current).driftY *= 0.7;
                                        }
                                        if ($.current?.diesOnContact) {
                                            safe($.current).velocityX *= 0.9;
                                            safe($.current).velocityY *= 0.9;
                                        }
                                        safe($.current).velocityX -= $.vectorX * $.distance;
                                        safe($.current).velocityY -= $.vectorY * $.distance;
                                    }
                                    if ($.current?.kind == Kind.AttackFly) {
                                        $.tmp0 = 0.3;
                                    } else {
                                        $.tmp0 = 0.17;
                                    }
                                    if ($.roomFrame % 4 == 1) {
                                        safe($.current).driftX += $.getRandomVectorPart($.tmp0 * 2);
                                        safe($.current).driftY += $.getRandomVectorPart();
                                        safe($.current).driftX *= 0.8;
                                        safe($.current).driftY *= 0.8;
                                        $.tmp1 = $.tileValues?.[$.getTileAt($.current?.positionX, $.current?.positionY)];
                                        $.tmp1 = !($.tmp1 < 1) && $.tmp1 != 3;
                                        $.tmp2 = $.tileValues?.[$.getTileAt($.current?.positionX + $.current?.driftX * 16, $.current?.positionY + $.current?.driftY * 16)];
                                        $.tmp2 = !($.tmp2 < 1) && $.tmp2 != 3;
                                        if (($.tmp1 || $.tmp2) && !($.tmp1 && $.tmp2)) {
                                            safe($.current).driftX *= 0.5;
                                            safe($.current).driftY *= 0.5;
                                        } else if ($.tmp1 && !$.tmp2) {
                                            safe($.current).driftX *= 1.3;
                                            safe($.current).driftY *= 1.3;
                                        }
                                    }
                                    if (safe($.current).hitsOnlyPlayer = $.roomFrame % 3 == 2) {
                                        if (!$.current?.orbitsDuke) {
                                            $.aux1 = 0.06;
                                            if ($.current?.positionY < 230) {
                                                safe($.current).driftY += $.aux1;
                                            }
                                            if ($.current?.positionY > 420) {
                                                safe($.current).driftY -= $.aux1;
                                            }
                                            if ($.current?.positionX > 540) {
                                                safe($.current).driftX -= $.aux1;
                                            }
                                            if ($.current?.positionX < 80) {
                                                safe($.current).driftX += $.aux1;
                                            }
                                        }
                                        safe($.current).velocityX += $.current?.driftX * 2;
                                        safe($.current).velocityY += $.current?.driftY * 2;
                                        safe($.current).velocityX *= 0.6;
                                        safe($.current).velocityY *= 0.6;
                                    }
                            }
                        } else {
                            $.runEnemyAi();
                        }
                    }
                }
            }
            $.stopProfiling(1);
            if (!($.bossBarCount < 1)) {
                $.maxBossCount = Math.max($.bossBarCount, $.maxBossCount);
                if ($.satanBoss?.satanPhase == 1 || $.satanBoss?.satanPhase == 2) {
                    $.maxBossCount--;
                    $.bossHealthFraction -= 1;
                }
                $.bossHealthFraction /= $.maxBossCount;
                safe(_root.hud?.bossBar?.bossBar)._xscale = 100 * $.bossHealthFraction;
                safe(_root.hud?.bossBar)._visible = true;
                if ($.isMiniBossBar) {
                    _root.hud?.bossBar?.gotoAndStop?.(3);
                    safe(_root.hud?.bossBar?.bossBar)._xscale *= 0.56;
                } else {
                    _root.hud?.bossBar?.gotoAndStop?.(1);
                }
            } else {
                _root.hud?.bossBar?.gotoAndStop?.(2);
                safe(_root.hud?.bossBar)._visible = false;
            }
        };
        /**
         * Fires one slow, high shot of `$.current` that explodes where it lands. It flies at Isaac unless randomDirection is set.
         * tintMode: nothing or false paints it green, 2 dark, any other value leaves the colour.
         */
        $.fireExplodingShot = function fireExplodingShot(tintMode: boolean | number, randomDirection: boolean): undefined {
            $.fireShotBurst(1, !randomDirection, 10);
            safe($.other).carriedBomb = true;
            safe($.other?.sprite)._xscale = safe($.other?.sprite)._yscale = 160;
            if ($.current?.kind != Kind.MonstroII) {
                safe($.other).velocityX *= 0.55;
                safe($.other).velocityY *= 0.55;
            }
            if (randomDirection) {
                $.tmp1 = Math.random() + 0.6;
                safe($.other).velocityX *= $.tmp1;
                safe($.other).velocityY *= $.tmp1;
            }
            safe($.other).fallAcceleration -= 0.3;
            safe($.other).fallSpeed *= 0.7;
            safe($.other).fallSpeed -= 13;
            if ($.current?.kind == Kind.Pestilence || $.current?.kind == Kind.MonstroII || $.current?.kind == Kind.HeadlessHorseman) {
                safe($.other).positionX -= $.current?.sprite?._xscale * 0.2;
                safe($.other).poisonType = true;
                safe($.other).splatColor = 30;
                if ($.current?.sprite?._currentframe < 7 || $.current?.kind == Kind.HeadlessHorseman) {
                    safe($.other).heightOffset -= 27;
                }
            }
            if ($.current?.kind == Kind.HeadlessHorseman || $.current?.kind == Kind.MomsHeart) {
                safe($.other).poisonType = 4;
                safe($.other).splatColor = 0;
            } else if (tintMode == 2) {
                $.setTint($.other, 0.2, 0.2, 0.2, 0, 0, 0);
            } else if (!tintMode) {
                $.setTint($.other, 0.4, 2, 0.5, 0, 0, 0);
            }
            if ($.current?.kind == Kind.Scolex) {
                safe($.other).heightOffset -= 40;
            }
        };
        /**
         * Calls the five functions that each handle some kinds of enemies. Only the one that knows the kind of `$.current` does
         * something.
         */
        $.updateEnemyGroups = function updateEnemyGroups(): void {
            switch ($.current?.kind) {
                case Kind.Blastocyst:
                case Kind.BlastocystMedium:
                case Kind.BlastocystSmall:
                    if (!($.lastVoiceFrame + 45 + random(100) > $.roomFrame) && random(100) == 0) {
                        $.lastVoiceFrame = $.roomFrame;
                        _root.playSound("boss2_bubbles" + random(2) + ".wav", 100);
                    }
                case Kind.Embryo:
                    $.tmp1 = $.current?.kind - 74;
                    $.tmp2 = [5, 17, 16, 15];
                    $.tmp3 = [1, 7, 10, 13];
                    $.tmp2 = $.tmp2?.[$.tmp1];
                    $.tmp3 = $.tmp3?.[$.tmp1];
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    if ($.roomFrame - $.current?.frame < 10) {
                        $.current?.sprite?.gotoAndStop?.($.tmp2);
                    }
                    if ($.current?.sprite?._currentframe == $.tmp2) {
                        safe($.current).velocityX *= 0.45;
                        safe($.current).velocityY *= 0.45;
                    }
                    $.playNextFrame();
                    if ($.current?.sprite?._currentframe == 1) {
                        $.current?.sprite?.gotoAndStop?.($.tmp3);
                    }
                    if ($.current?.sprite?._currentframe == 13 && $.current?.sprite?.sprite?._currentframe == 17) {
                        if (!($.lastBossSoundFrame + 5 + random(20) > $.roomFrame)) {
                            $.lastBossSoundFrame = $.roomFrame;
                            _root.playSound("gooattach0" + random(2) + ".wav", 40 + random(30));
                        }
                    }
                    if ($.current?.sprite?._currentframe == 10 && $.current?.sprite?.sprite?._currentframe == 18) {
                        _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 60);
                    }
                    if (($.current?.sprite?._currentframe == 2 || $.current?.sprite?._currentframe == 7 || $.current?.sprite?._currentframe == 8) && $.current?.sprite?.sprite?._currentframe == 22) {
                        _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 80);
                    }
                    if ($.current?.sprite?._currentframe == 3 && $.current?.sprite?.sprite?._currentframe == 24) {
                        _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 100);
                    }
                    if ($.current?.sprite?._currentframe == 5 && $.current?.sprite?.sprite?._currentframe == 22) {
                        _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 120);
                    }
                    safe($.current).isTangible = ($.current?.sprite?._currentframe != 4 || $.current?.sprite?.sprite?._currentframe < 11) && ($.current?.sprite?._currentframe != 5 || $.current?.sprite?.sprite?._currentframe > 21);
                    switch ($.current?.sprite?._currentframe) {
                        case 10:
                            if ($.current?.sprite?.sprite?._currentframe == 1) {
                                if (random(2) == 0) {
                                    $.current?.sprite?.gotoAndStop?.(11);
                                } else {
                                    safe($.current).aimX = undefined;
                                }
                            } else {
                                $.wander();
                            }
                            if ($.current?.sprite?.sprite?._currentframe > 19) {
                                safe($.current).velocityX *= 0.6;
                                safe($.current).velocityY *= 0.6;
                            }
                            break;
                        case 11:
                            if ($.current?.sprite?.sprite?._currentframe == 21) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 8);
                                _root.playSound("heartout.wav");
                            }
                            break;
                        case 7:
                            if ($.current?.sprite?.sprite?._currentframe == 1) {
                                $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1500);
                                $.tmp1 = 0;
                                if ($.distance < 250) {
                                    if (random(2) == 0) {
                                        $.current?.sprite?.gotoAndStop?.(8);
                                        $.tmp1 = 0.4;
                                    } else {
                                        $.tmp1 = 1.5;
                                    }
                                } else {
                                    $.tmp1 = 1.5;
                                    $.vectorX = $.getRandomVectorPart(10);
                                    $.vectorY = $.getRandomVectorPart();
                                    $.distance = 10;
                                }
                                $.tmp1 /= $.distance;
                                safe($.current).aimX = -$.vectorX * $.tmp1;
                                safe($.current).aimY = -$.vectorY * $.tmp1;
                            }
                        case 8:
                            if ($.current?.sprite?.sprite?._currentframe < 23 && $.current?.sprite?.sprite?._currentframe > 4) {
                                if ($.current?.aimX != undefined) {
                                    safe($.current).velocityX += $.current?.aimX;
                                    safe($.current).velocityY += $.current?.aimY;
                                }
                            } else {
                                safe($.current).velocityX *= 0.9;
                                safe($.current).velocityY *= 0.9;
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 23 && $.current?.sprite?._currentframe == 8) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10, random(2) * 2);
                            }
                            break;
                        case 1:
                            if ($.current?.kind == Kind.Blastocyst) {
                                $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1500);
                                $.tmp1 = 0;
                                if ($.distance < 250) {
                                    if (random(2) == 0) {
                                        $.current?.sprite?.gotoAndStop?.(3);
                                        $.tmp1 = 0.4;
                                    } else {
                                        $.current?.sprite?.gotoAndStop?.(2);
                                        $.tmp1 = 1.5;
                                    }
                                } else {
                                    $.tmp1 = 3;
                                    $.current?.sprite?.gotoAndStop?.(4);
                                }
                                $.tmp1 /= $.distance;
                                safe($.current).aimX = -$.vectorX * $.tmp1;
                                safe($.current).aimY = -$.vectorY * $.tmp1;
                            }
                            break;
                        case 5:
                        case 3:
                            if ($.current?.sprite?.sprite?._currentframe == 23 && $.roomFrame > 60) {
                                if ($.current?.sprite?._currentframe == 5) {
                                    $.shootCross($.current?.positionX, $.current?.positionY + 25, 10, true);
                                } else {
                                    $.fireShotBurst(8, false);
                                }
                            }
                        case 2:
                            if ($.current?.sprite?.sprite?._currentframe < 23 && $.current?.sprite?.sprite?._currentframe > 4) {
                                if ($.current?.aimX != undefined) {
                                    safe($.current).velocityX += $.current?.aimX;
                                    safe($.current).velocityY += $.current?.aimY;
                                }
                            } else {
                                safe($.current).velocityX *= 0.9;
                                safe($.current).velocityY *= 0.9;
                            }
                            break;
                        case 6:
                        case 9:
                            if ($.current?.kind == Kind.BlastocystMedium && $.current?.sprite?.sprite?._currentframe == 19 || $.current?.kind == Kind.Blastocyst && $.current?.sprite?.sprite?._currentframe == 30) {
                                if ($.current?.kind == Kind.Blastocyst) {
                                    $.tmp1 = 30;
                                } else {
                                    $.tmp1 = 20;
                                }
                                $.tmp1 = $.getRandomVectorPart($.tmp1);
                                $.tmp2 = $.getRandomVectorPart();
                                $.tmp3 = 0.3;
                                $.other = $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2, 0, $.tmp1 * $.tmp3, $.tmp2 * $.tmp3, 0, $.current?.kind + 1);
                                $.third = $.createThing($.current?.positionX - $.tmp1, $.current?.positionY - $.tmp2, 0, -$.tmp1 * $.tmp3, -$.tmp2 * $.tmp3, 0, $.current?.kind + 1);
                                safe($.other).frame = -100;
                                safe($.third).frame = -100;
                                safe($.current).isEnding = true;
                                safe($.current).keepsFrameOnDeath = true;
                            }
                            break;
                        case 13:
                            $.wander();
                            if ($.current?.sprite?.sprite?._currentframe == 1) {
                                safe($.current).aimX = undefined;
                            }
                            if ($.current?.sprite?.sprite?._currentframe > 19) {
                                safe($.current).velocityX *= 0.6;
                                safe($.current).velocityY *= 0.6;
                            }
                    }
                    break;
                case Kind.FistulaSmall:
                    safe($.current).passesThroughEnemies = true;
                case Kind.FistulaMedium:
                case Kind.Fistula:
                    if ($.current?.championType == 15) {
                        safe($.current).velocityX *= 0.9;
                        safe($.current).velocityY *= 0.9;
                    }
                    $.tmp1 = $.current?.kind - 71;
                    if ($.roomFrame - $.current?.frame < 10) {
                        $.current?.sprite?.gotoAndStop?.(4 + $.tmp1 * 3);
                    }
                    if ($.current?.sprite?._currentframe == 4 + $.tmp1 * 3) {
                        $.playNextFrame();
                        safe($.current).velocityX *= 0.45;
                        safe($.current).velocityY *= 0.45;
                    }
                    if ($.current?.sprite?._currentframe != 4 + $.tmp1 * 3) {
                        $.current?.sprite?.gotoAndStop?.(2 + $.tmp1 * 3);
                        $.tmp2 = 0.2 + $.tmp1 * 0.18;
                        if ($.current?.velocityX > 0) {
                            $.vectorX = $.tmp2;
                        } else {
                            $.vectorX = -$.tmp2;
                        }
                        if ($.current?.velocityY > 0) {
                            $.vectorY = $.tmp2;
                        } else {
                            $.vectorY = -$.tmp2;
                        }
                        safe($.current).velocityX *= 0.9;
                        safe($.current).velocityY *= 0.9;
                        safe($.current).velocityX += $.vectorX;
                        safe($.current).velocityY += $.vectorY;
                    }
                    break;
                case Kind.Membrain:
                    if ($.current?.sprite?._currentframe == 5) {
                        if ($.current?.sprite?.sprite?._currentframe == 26) {
                            _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 80);
                        }
                    }
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            $.wander();
                            if (random(30) == 0) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 30) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10, true);
                            }
                    }
                    $.faceSideways(100);
                    break;
                case Kind.Brain:
                    if ($.roomFrame % 3 == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY + 8, 1 + random(10), Math.random() * 0.5 + 0.2);
                    }
                    $.markTile($.current);
                    if (!$.current?.chargeState) {
                        $.runStraight(0.75);
                        safe($.current).velocityX *= 0.85;
                        safe($.current).velocityY *= 0.8;
                        if (($.roomFrame + $.current?.index) % 7 == 0) {
                            safe($.current).chargeState = $.tryStartCharge();
                        }
                    } else if ($.current?.hasBumped) {
                        safe($.current).chargeState = false;
                        safe($.current).aimX = safe($.current).aimY = undefined;
                    } else {
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                        safe($.current).velocityX += $.current?.aimX;
                        safe($.current).velocityY += $.current?.aimY;
                        $.getTilePosition($.current?.tileIndex);
                        if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                            safe($.current).positionY *= 0.9;
                            safe($.current).positionY += $.vectorY * 0.1;
                        } else {
                            safe($.current).positionX *= 0.9;
                            safe($.current).positionX += $.vectorX * 0.1;
                        }
                    }
                    if ($.lastEnemyCount < 5) {
                        $.tmp11 = ($.roomFrame + $.current?.index) % 12 == 0;
                        $.tmp2 = ($.roomFrame + $.current?.index) % 12 == 6;
                    } else if ($.lastEnemyCount < 10) {
                        $.tmp11 = ($.roomFrame + $.current?.index) % 18 == 0;
                        $.tmp2 = ($.roomFrame + $.current?.index) % 18 == 9;
                    } else {
                        $.tmp11 = ($.roomFrame + $.current?.index) % 24 == 0;
                        $.tmp2 = ($.roomFrame + $.current?.index) % 24 == 12;
                    }
                    if (either($.tmp11, $.getVectorLength($.current?.velocityX, $.current?.velocityY) > 3 && $.tmp2)) {
                        $.other = $.createEffect("bloo", $.current?.positionX, $.current?.positionY, 0, 123);
                        if ($.current?.isChampion) {
                            safe($.other).championColor = $.current?.championColor;
                            safe($.other).isChampion = true;
                            $.updateTint($.other);
                        } else {
                            $.setTint($.other, $.current?.creepBrightness, $.current?.creepBrightness, $.current?.creepBrightness, 0, 0, 0);
                        }
                    }
                    break;
                case Kind.Boil:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.tmp1 = $.current?.hp / $.healthByKind?.[$.current?.kind];
                    if (!($.tmp1 < 1)) {
                        $.playNextFrame();
                        if ($.current?.sprite?._currentframe == 1) {
                            if (either(!$.current?.belongsToBoss, random(50) == 0)) {
                                if (either($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 230), random(4) == 0)) {
                                    $.current?.sprite?.gotoAndStop?.(5);
                                } else {
                                    $.current?.sprite?.gotoAndStop?.(2);
                                }
                            } else {
                                $.current?.sprite?.sprite?.gotoAndStop?.(1);
                            }
                            safe($.current).fire = 0;
                        } else if ($.current?.sprite?._currentframe == 5) {
                            if (safe($.current).fire++ == 10) {
                                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 250 - Math.random() * 20) && !$.current?.belongsToBoss) {
                                    $.fireShotBurst(3 + random(2), true, 10);
                                } else {
                                    $.fireShotBurst(3 + random(2), false, 10);
                                }
                            }
                        }
                    } else {
                        safe($.current).fire = 0;
                        safe($.current).hp += $.current?.hppp * 1.2;
                        if ($.current?.belongsToBoss) {
                            safe($.current).hppp += 0.01;
                        } else {
                            safe($.current).hppp += 0.02;
                        }
                        safe($.current).hppp *= 0.9;
                        $.current?.sprite?.gotoAndStop?.(1);
                        $.current?.sprite?.sprite?.gotoAndStop?.(Math.max(1, 14 - Math.round($.tmp1 * 13)));
                    }
                    break;
                case Kind.BoomFly:
                    if ($.current?.altState) {
                        safe($.current).doesNotExplode = true;
                        $.current?.sprite?.gotoAndStop?.(9);
                        $.drawStain($.current?.positionX, $.current?.positionY, 1 + random(10), Math.random() * 0.3 + 0.3);
                        if (!($.previousBossBarCount > 0) || $.peepBoss == undefined) {
                            safe($.current).isEnding = true;
                        }
                    }
                    if ($.current?.variant == 2) {
                        safe($.current).doesNotExplode = true;
                    }
                    if ($.itemCounts?.[Item.Skatole]) {
                        $.tmp1 = 0.25;
                    } else {
                        $.tmp1 = 0.45;
                    }
                    if ($.current?.velocityY > 0) {
                        $.tmp2 = $.tmp1;
                    } else {
                        $.tmp2 = -$.tmp1;
                    }
                    if ($.current?.velocityX > 0) {
                        $.tmp1 = $.tmp1;
                    } else {
                        $.tmp1 = -$.tmp1;
                    }
                    safe($.current).velocityX *= 0.9;
                    safe($.current).velocityY *= 0.9;
                    safe($.current).velocityX += $.tmp1;
                    safe($.current).velocityY += $.tmp2;
                    break;
                case Kind.MonstroII:
                case Kind.Monstro:
                    if ($.bossVariant && $.current?.kind == Kind.MonstroII) {
                        $.blackBloodMode = 2;
                    }
                    safe($.current).isTangible = ($.current?.sprite?._currentframe != 6 || $.current?.sprite?.sprite?._currentframe > 22 || $.current?.sprite?.sprite?._currentframe < 8) && ($.current?.sprite?._currentframe != 2 || $.current?.sprite?.sprite?._currentframe < 8) && ($.current?.sprite?._currentframe != 3 || $.current?.sprite?.sprite?._currentframe > 33) && $.current?.sprite?._currentframe != 5;
                    $.monstroExtraStep = $.current?.kind == Kind.MonstroII && $.roomFrame % 2 == 0 && $.current?.championType == 14;
                    if ($.current?.weapon) {
                        $.playNextFrame();
                        if ($.monstroExtraStep) {
                            $.playNextFrame();
                        }
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                        switch ($.current?.sprite?._currentframe) {
                            case 2:
                                if ($.current?.sprite?.sprite?._currentframe == 16) {
                                    safe($.current).isFinished = true;
                                }
                                break;
                            case 3:
                                if (!$.current?.isTangible) {
                                    $.other = $.current?.linked;
                                    if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, 1000)! > 0) {
                                        safe($.current).velocityX -= $.vectorX * 0.01;
                                        safe($.current).velocityY -= $.vectorY * 0.01;
                                    }
                                }
                                if ($.current?.sprite?.sprite?._currentframe == 32) {
                                    for ($.j of keys($.things)) {
                                        $.other = $.things?.[$.j];
                                        if ($.other?.kind > 9 && !eq($.current, $.other)) {
                                            if ($.getDistanceWithin($.other?.positionX, $.other?.positionY, $.current?.positionX, $.current?.positionY, 80)) {
                                                $.hurtThing($.other, 120);
                                            }
                                        }
                                    }
                                } else if ($.current?.sprite?.sprite?._currentframe == 72) {
                                    $.current?.sprite?.gotoAndStop?.(2);
                                }
                        }
                    } else {
                        safe($.current).ignoresWalls = !$.current?.isTangible;
                        safe($.current).isFlying = !$.current?.isTangible;
                        if (($.roomFrame + $.current?.index) % 5 == 0 && $.roomFrame > 10) {
                            $.drawStain($.current?.positionX, $.current?.positionY, 1 + random(10), (Math.random() + 1) * $.current?._xscale / 100);
                        }
                        safe($.current).velocityX *= 0.9;
                        safe($.current).velocityY *= 0.9;
                        switch ($.current?.currentAction) {
                            case 10:
                                $.current?.sprite?.gotoAndStop?.(7);
                                if ($.monstroExtraStep) {
                                    $.playNextFrame();
                                }
                                $.playNextFrame();
                                if ($.current?.sprite?._currentframe == 1) {
                                    safe($.current).currentAction = undefined;
                                }
                                break;
                            default:
                                if ($.current?.frame + 10 > $.roomFrame) {
                                    safe($.current).currentAction = 10;
                                    $.current?.sprite?.gotoAndStop?.(7);
                                } else {
                                    safe($.current).actionDone = false;
                                    safe($.current).aimX = undefined;
                                    $.current?.sprite?.gotoAndStop?.(1);
                                    if ($.current?.kind == Kind.MonstroII && !$.bossVariant) {
                                        $.vectorY = $.current?.positionY - $.player?.positionY;
                                        if (Math.abs($.vectorY) < 20 + Math.random() * 50) {
                                            safe($.current).currentAction = 1;
                                        } else if (random(2) == 0) {
                                            safe($.current).currentAction = 2;
                                        } else {
                                            safe($.current).currentAction = 0;
                                        }
                                    } else {
                                        safe($.current).currentAction = random(3);
                                        if ($.current?.championType == 2 && $.current?.currentAction == 2) {
                                            safe($.current).currentAction = 1;
                                        }
                                    }
                                    if ($.current?.currentAction == 2) {
                                        _root.playSound("Boss_Lite_Roar.mp", 100);
                                    }
                                    if ($.current?.currentAction == 0) {
                                        _root.playSound("Boss_Lite_Roar.mp", 50);
                                    }
                                    if ($.current?.currentAction == 1) {
                                        $.faceSideways($.current?.positionX - $.player?.positionX);
                                        safe($.current).aimX = $.current?.positionX - $.player?.positionX;
                                    }
                                }
                                break;
                            case 1:
                                $.playNextFrame();
                                if ($.current?.sprite?._currentframe == 1 && $.current?.actionDone) {
                                    safe($.current).currentAction = undefined;
                                } else {
                                    if ($.bossVariant && $.current?.kind == Kind.MonstroII) {
                                        $.current?.sprite?.gotoAndStop?.(8);
                                        $.faceSideways($.current?.positionX - $.player?.positionX);
                                    } else {
                                        $.current?.sprite?.gotoAndStop?.(4);
                                    }
                                    if ($.current?.kind == Kind.MonstroII) {
                                        if ($.current?.sprite?.sprite?._currentframe > 27 && $.current?.sprite?.sprite?._currentframe < 60) {
                                            if ($.bossVariant) {
                                                if ($.current?.sprite?.sprite?._currentframe == 29) {
                                                    $.fireExplodingShot(true);
                                                }
                                                safe($.current).actionDone = true;
                                            } else {
                                                safe($.current).aimY = 0;
                                                safe($.current).aimX = -$.current?.sprite?._xscale;
                                                $.fireLaser($.current);
                                                safe($.current).actionDone = true;
                                            }
                                        }
                                    } else if ($.current?.sprite?.sprite?._currentframe > 23 && !$.current?.actionDone) {
                                        _root.playSound("Boss_Spit_Blob_Barf.mp", 100);
                                        $.fireShotBurst(13, true);
                                        safe($.current).actionDone = true;
                                    }
                                }
                                break;
                            case 0:
                                $.current?.sprite?.gotoAndStop?.(6);
                                $.playNextFrame();
                                if ($.monstroExtraStep) {
                                    $.playNextFrame();
                                }
                                if ($.current?.aimX == undefined) {
                                    $.tmp1 = $.player?.positionX;
                                    $.tmp2 = $.player?.positionY;
                                    $.tmp1 = $.getTileAt($.tmp1, $.tmp2);
                                    if ($.tileValues?.[$.tmp1] < 1) {
                                        $.getTilePosition($.tmp1);
                                        safe($.current).aimX = $.vectorX;
                                        safe($.current).aimY = $.vectorY;
                                    }
                                }
                                if ($.current?.sprite?.sprite?._currentframe == 23) {
                                    _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 50);
                                    if ($.current?.kind == Kind.MonstroII) {
                                        $.tmp1 = $.current?.positionX;
                                        $.tmp2 = $.current?.positionY;
                                        for ($.k of keys($.things)) {
                                            $.other = $.things?.[$.k];
                                            if ($.other?.hasFlyMovement) {
                                                if ($.getDistanceWithin($.tmp1, $.tmp2, $.other?.positionX, $.other?.positionY, 60)) {
                                                    $.hurtThing($.other, 30);
                                                }
                                            }
                                        }
                                    }
                                }
                                if ($.current?.aimX != undefined && $.current?.sprite?._currentframe == 1) {
                                    if (random(2) == 0) {
                                        safe($.current).currentAction = safe($.current).aimX = undefined;
                                    } else {
                                        _root.playSound("Boss_Lite_Roar.mp", 40);
                                        safe($.current).aimX = undefined;
                                    }
                                } else if ($.current?.aimX != undefined && $.current?.sprite?.sprite?._currentframe < 24) {
                                    $.vectorX = $.current?.positionX - $.current?.aimX;
                                    $.vectorY = $.current?.positionY - $.current?.aimY;
                                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                    $.distance = 1.2 / $.distance;
                                    if ($.current?.championType == 14) {
                                        $.distance *= 1.5;
                                    }
                                    safe($.current).velocityX -= $.vectorX * $.distance;
                                    safe($.current).velocityY -= $.vectorY * $.distance;
                                    safe($.current).velocityX *= 0.9;
                                    safe($.current).velocityY *= 0.9;
                                    $.faceSideways($.vectorX);
                                } else {
                                    safe($.current).velocityX *= 0.8;
                                    safe($.current).velocityY *= 0.8;
                                }
                                break;
                            case 2:
                                $.current?.sprite?.gotoAndStop?.(2);
                                $.playNextFrame();
                                if ($.monstroExtraStep) {
                                    $.playNextFrame();
                                }
                                if ($.current?.sprite?._currentframe == 1) {
                                    $.current?.sprite?.gotoAndStop?.(3);
                                    safe($.current).currentAction = 3;
                                    safe($.current).actionDone = false;
                                    safe($.current).aimX = undefined;
                                }
                                break;
                            case 3:
                                if ($.monstroExtraStep) {
                                    $.playNextFrame();
                                }
                                $.playNextFrame();
                                if ($.current?.sprite?._currentframe == 1) {
                                    $.isRepeatJump = !$.isRepeatJump;
                                    if (!$.isRepeatJump || $.current?.kind != Kind.MonstroII) {
                                        safe($.current).currentAction = undefined;
                                        safe($.current).aimX = undefined;
                                    } else {
                                        safe($.current).currentAction = 2;
                                        safe($.current).aimX = undefined;
                                    }
                                }
                                if ($.current?.aimX == undefined) {
                                    $.tmp1 = $.player?.positionX;
                                    $.tmp2 = $.player?.positionY;
                                    $.tmp1 = $.getTileAt($.tmp1, $.tmp2);
                                    if ($.tileValues?.[$.tmp1] < 1) {
                                        $.getTilePosition($.tmp1);
                                        safe($.current).aimX = $.vectorX;
                                        safe($.current).aimY = $.vectorY;
                                    }
                                }
                                if ($.current?.sprite?.sprite?._currentframe == 33 || $.current?.sprite?.sprite?._currentframe == 34 && $.monstroExtraStep) {
                                    $.tmp3 = 5;
                                    if ($.current?.kind == Kind.MonstroII) {
                                        $.tmp1 = $.current?.positionX;
                                        $.tmp2 = $.current?.positionY;
                                        for ($.k of keys($.things)) {
                                            $.other = $.things?.[$.k];
                                            if ($.other?.hasFlyMovement) {
                                                if ($.getDistanceWithin($.tmp1, $.tmp2, $.other?.positionX, $.other?.positionY, 70)) {
                                                    $.hurtThing($.other, 30);
                                                }
                                            }
                                        }
                                        if ($.isRepeatJump) {
                                            if ($.bossVariant) {
                                                if ($.lastEnemyCount < 3) {
                                                    $.other = [];
                                                    safe($.other)[0] = $.createThing($.tmp1, $.tmp2, 0, $.tmp3, 0, 0, Kind.Clotty);
                                                    safe($.other?.[0]).hp -= 20;
                                                    if ($.lastEnemyCount < 2) {
                                                        safe($.other)[1] = $.createThing($.tmp1, $.tmp2, 0, -$.tmp3, 0, 0, Kind.Clotty);
                                                        safe($.other?.[1]).hp -= 20;
                                                        _root.playSound("summonsound.wav", 150);
                                                    } else {
                                                        _root.playSound("summonsound.wav", 100);
                                                    }
                                                }
                                            } else {
                                                $.other = [];
                                                safe($.other)[0] = $.createThing($.tmp1, $.tmp2, 0, $.tmp3, 0, 0, Kind.Sucker);
                                                safe($.other)[2] = $.createThing($.tmp1, $.tmp2, 0, 0, $.tmp3, 0, Kind.Sucker);
                                                safe($.other?.[0]).diesOnContact = true;
                                                safe($.other?.[2]).diesOnContact = true;
                                                if ($.current?.championType != 14) {
                                                    safe($.other)[1] = $.createThing($.tmp1, $.tmp2, 0, -$.tmp3, 0, 0, Kind.Sucker);
                                                    safe($.other)[3] = $.createThing($.tmp1, $.tmp2, 0, 0, -$.tmp3, 0, Kind.Sucker);
                                                    safe($.other?.[1]).diesOnContact = true;
                                                    safe($.other?.[3]).diesOnContact = true;
                                                    _root.playSound("summonsound.wav", 150);
                                                } else {
                                                    _root.playSound("summonsound.wav", 100);
                                                }
                                            }
                                        } else if ($.bossVariant) {
                                            $.other = $.createEffect("bloo", $.current?.positionX, $.current?.positionY);
                                            safe($.other)._xscale *= 3;
                                            safe($.other)._yscale = $.other?._xscale;
                                            safe($.other).staysDuringFight = true;
                                            $.setTint($.other, 0, 0, 0, 0, 0, 0);
                                        } else {
                                            $.shootCross($.current?.positionX, $.current?.positionY, 10, true);
                                        }
                                    } else {
                                        $.fireShotBurst(18);
                                    }
                                    _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 100);
                                }
                                if ($.current?.aimX != undefined && $.current?.sprite?.sprite?._currentframe < 32) {
                                    $.vectorX = $.current?.positionX - $.current?.aimX;
                                    $.vectorY = $.current?.positionY - $.current?.aimY;
                                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                    $.distance = (0.3 + $.distance * 0.006) / $.distance;
                                    safe($.current).velocityX -= $.vectorX * $.distance;
                                    safe($.current).velocityY -= $.vectorY * $.distance;
                                } else {
                                    safe($.current).velocityX *= 0.8;
                                    safe($.current).velocityY *= 0.8;
                                }
                        }
                    }
                    break;
                case Kind.Leech:
                case Kind.Spitty:
                case Kind.Charger:
                case Kind.Maggot:
                    safe($.current).ignoresWalls = $.roomFrame % 2 == 0;
                    safe($.current).isHunting = $.current?.kind == Kind.Charger || $.current?.kind == Kind.Leech;
                    $.markTile($.current);
                    if (safe($.current).fire-- > 0) {
                        safe($.current).velocityX *= 0.85;
                        safe($.current).velocityY *= 0.85;
                        $.current?.sprite?.sprite?.nextFrame?.();
                        if ($.current?.sprite?.sprite?._currentframe == $.current?.sprite?.sprite?._totalframes) {
                            safe($.current).fire = 0;
                        }
                        if ($.current?.sprite?.sprite?._currentframe == 8) {
                            $.tmp1 = 8;
                            if (Math.abs($.current?.aimX) > Math.abs($.current?.aimY)) {
                                safe($.current).aimY = 0;
                                if ($.current?.aimX > 0) {
                                    safe($.current).aimX = $.tmp1;
                                } else {
                                    safe($.current).aimX = -$.tmp1;
                                }
                            } else {
                                safe($.current).aimX = 0;
                                if ($.current?.aimY > 0) {
                                    safe($.current).aimY = $.tmp1;
                                } else {
                                    safe($.current).aimY = -$.tmp1;
                                }
                            }
                            $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, $.current?.aimX, $.current?.aimY, 0, Kind.EnemyShot, $.current?.kind);
                            safe($.other).heightOffset = -14;
                            safe($.other).fallAcceleration = -0.08;
                            safe($.current).aimX = undefined;
                        }
                    } else if (!$.current?.chargeState) {
                        if ($.current?.kind == Kind.Maggot) {
                            $.runStraight(0.75);
                        } else if ($.current?.kind == Kind.Leech) {
                            $.runStraight(0.85);
                        } else if ($.current?.kind == Kind.Spitty) {
                            $.runStraight(0.72);
                        } else {
                            $.runStraight(0.6);
                        }
                        safe($.current).velocityX *= 0.85;
                        safe($.current).velocityY *= 0.7;
                        if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                            $.tmp1 = 1;
                            $.faceSideways(-$.current?.velocityX);
                        } else if ($.current?.velocityY > 0) {
                            $.tmp1 = 2;
                        } else {
                            $.tmp1 = 5;
                        }
                        $.current?.sprite?.gotoAndStop?.($.tmp1);
                        if ($.current?.isHunting && ($.roomFrame + $.current?.index) % 4 == 0) {
                            if (safe($.current).chargeState = $.tryStartCharge($.current?.kind == Kind.Leech)) {
                                if ($.current?.kind == Kind.Leech) {
                                    if (!($.lastVoiceFrame + 20 > $.roomFrame)) {
                                        $.lastVoiceFrame = $.roomFrame;
                                        _root.playSound("leech" + random(3) + ".wav");
                                    }
                                    safe($.current).aimX *= 1.55;
                                    safe($.current).aimY *= 1.55;
                                } else {
                                    if (!($.lastChargeSoundFrame + 20 > $.roomFrame)) {
                                        $.lastChargeSoundFrame = $.roomFrame;
                                        _root.playSound("maggotcharge" + random(2) + ".wav");
                                    }
                                    safe($.current).aimX *= 1.3;
                                    safe($.current).aimY *= 1.3;
                                }
                            }
                        } else if (random(35) == 0 && $.current?.kind == Kind.Spitty) {
                            $.current?.sprite?.gotoAndStop?.($.current?.sprite?._currentframe + 5);
                            safe($.current).aimX = $.current?.velocityX;
                            safe($.current).aimY = $.current?.velocityY;
                            safe($.current).fire = 50;
                        }
                    } else if ($.current?.hasBumped) {
                        safe($.current).chargeState = false;
                        safe($.current).aimX = safe($.current).aimY = undefined;
                    } else {
                        if ($.current?.kind == Kind.Charger) {
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                        } else {
                            safe($.current).velocityX *= 0.9;
                            safe($.current).velocityY *= 0.9;
                        }
                        safe($.current).velocityX += $.current?.aimX;
                        safe($.current).velocityY += $.current?.aimY;
                        $.getTilePosition($.current?.tileIndex);
                        if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                            $.tmp1 = 7;
                            $.faceSideways(-$.current?.velocityX);
                            safe($.current).positionY *= 0.9;
                            safe($.current).positionY += $.vectorY * 0.1;
                        } else {
                            if ($.current?.velocityY > 0) {
                                $.tmp1 = 6;
                            } else {
                                $.tmp1 = 8;
                            }
                            safe($.current).positionX *= 0.9;
                            safe($.current).positionX += $.vectorX * 0.1;
                        }
                        if ($.current?.kind == Kind.Leech) {
                            if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                                $.tmp1 = 1;
                            } else if ($.current?.velocityY > 0) {
                                $.tmp1 = 2;
                            } else {
                                $.tmp1 = 5;
                            }
                        }
                        $.current?.sprite?.gotoAndStop?.($.tmp1);
                    }
                    $.stopProfiling(0);
                    break;
                case Kind.Leaper:
                    if (random(7) == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() * 0.12);
                    }
                case Kind.FlamingHopper:
                case Kind.Hopper:
                    if ($.current?.isFlying) {
                        if ($.current?.sprite?._currentframe < 5) {
                            $.playNextFrame();
                            $.current?.sprite?.gotoAndStop?.(5);
                            safe($.current).aimX = $.player?.positionX;
                            safe($.current).aimY = $.player?.positionY;
                            safe($.current).tmp1 = 0;
                        } else {
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                            if ($.current?.sprite?._currentframe == 5 && $.current?.sprite?.sprite?._currentframe > 6 || $.current?.sprite?._currentframe == 6 && $.current?.sprite?.sprite?._currentframe < 18) {
                                safe($.current).tmp1 += 0.02;
                                safe($.current).positionX = $.current?.aimX * $.current?.tmp1 + $.current?.positionX * (1 - $.current?.tmp1);
                                safe($.current).positionY = $.current?.aimY * $.current?.tmp1 + $.current?.positionY * (1 - $.current?.tmp1);
                                safe($.current).isTangible = false;
                            } else {
                                safe($.current).isTangible = true;
                            }
                            if ($.current?.sprite?._currentframe == 5) {
                                $.playNextFrame();
                                // @ts-expect-error Right: playNextFrame has moved the playhead, the compiler does not know that.
                                if ($.current?.sprite?._currentframe == 1) {
                                    $.current?.sprite?.gotoAndStop?.(6);
                                }
                            } else {
                                $.playNextFrame();
                                if ($.current?.sprite?.sprite?._currentframe == 19) {
                                    _root.playSound("Meat_impacts_" + random(3) + ".wav", 200);
                                    $.shootCross($.current?.positionX, $.current?.positionY, 9);
                                }
                                if ($.current?.sprite?._currentframe == 1) {
                                    safe($.current).isFlying = false;
                                    safe($.current).aimX = undefined;
                                }
                            }
                        }
                    } else {
                        $.hopAround();
                        safe($.current).velocityX *= 0.7;
                        safe($.current).velocityY *= 0.7;
                        if ($.current?.kind == Kind.Leaper) {
                            if ($.current?.aimX == undefined && random(7) == 0) {
                                safe($.current).isFlying = true;
                            }
                        }
                    }
                    break;
                case Kind.Chub:
                    if ($.bossVariant) {
                        $.tmp1 = $.current?.hp / $.healthByKind?.[$.current?.kind];
                        safe($.current)._xscale = safe($.current)._yscale = 70 + $.tmp1 * 35;
                        safe($.current).velocityX *= 1.1 - $.tmp1 * 0.14;
                    }
                    $.chubSegmentCount++;
                    safe($.current).segmentNumber = $.chubSegmentCount;
                    safe($.chubSegments)[$.chubSegmentCount] = $.current;
                    if ($.roomFrame - 20 < $.current?.frame) {
                        $.current?.sprite?.gotoAndStop?.($.chubSegmentCount + 9);
                    }
                    if (!($.current?.sprite?._currentframe < 10)) {
                        $.playNextFrame();
                        safe($.current).velocityX = 0;
                        safe($.current).velocityY = 0;
                        if ($.current?.segmentNumber == 3 && !$.current?.isTailAdjusted) {
                            safe($.current).isTailAdjusted = true;
                            safe($.current).positionX *= 0.65;
                            safe($.current).positionY *= 0.65;
                            safe($.current).positionX += $.chubSegments?.[2]?.positionX * 0.35;
                            safe($.current).positionY += $.chubSegments?.[2]?.positionY * 0.35;
                        }
                    }
                    if ($.current?.sprite?._currentframe < 10) {
                        $.current?.sprite?.gotoAndStop?.($.chubSegmentCount);
                        $.markTile($.current);
                        if ($.chubSegmentCount != 1) {
                            $.other = $.chubSegments?.[$.chubSegmentCount - 1];
                            if ($.other?.trailX?.length > 0) {
                                $.tmp10 = true;
                                while ($.tmp10) {
                                    if ($.current?.championType == 9) {
                                        $.tmp0 = Math.min(15 - $.chubSegmentCount * 2, $.other?.trailX?.length - 1);
                                    } else {
                                        $.tmp0 = Math.min(17 - $.chubSegmentCount * 2, $.other?.trailX?.length - 1);
                                    }
                                    $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.trailX?.[$.tmp0], $.other?.trailY?.[$.tmp0], 1000);
                                    $.tmp2 = 10;
                                    if ($.distance < $.tmp2) {
                                        safe($.current).positionX = $.other?.trailX?.[$.tmp0];
                                        safe($.current).positionY = $.other?.trailY?.[$.tmp0];
                                        $.tmp10 = false;
                                    } else {
                                        $.distance = $.tmp2 / $.distance;
                                        $.vectorX *= $.distance;
                                        $.vectorY *= $.distance;
                                        safe($.current).positionX -= $.vectorX;
                                        safe($.current).positionY -= $.vectorY;
                                        $.other?.trailX?.push?.($.other?.trailX?.[$.tmp0] + $.vectorX);
                                        $.other?.trailY?.push?.($.other?.trailY?.[$.tmp0] + $.vectorY);
                                    }
                                }
                            }
                        } else {
                            $.current?.sprite?.gotoAndStop?.(1);
                            $.damageTile($.current?.tileAhead);
                            switch ($.current?.currentAction) {
                                default:
                                    $.runStraight(1.5);
                                    if (!($.current?.lastChargeFrame + 50 > $.roomFrame)) {
                                        if ($.tryStartCharge()) {
                                            safe($.current).lastChargeFrame = $.roomFrame;
                                            safe($.current).currentAction = 2;
                                            _root.playSound("Monster_Roar_0.mp", 100);
                                        }
                                    }
                                    if ($.current?.currentAction != 2 && random(100) == 0 && $.lastEnemyCount < 5 && either($.current?.championType != 8 || $.lastEnemyCount < 4, random(4) == 0)) {
                                        _root.playSound("Monster_Roar_1.mp", 100);
                                        safe($.current).currentAction = 3;
                                        $.chubSpawnTimer = $.roomFrame + 10;
                                    }
                                    $.tmp2 = 0;
                                    break;
                                case 4:
                                    $.tmp2 = 12;
                                    safe($.current).carriedBomb++;
                                    if ($.current?.carriedBomb > 35) {
                                        safe($.current).carriedBomb = undefined;
                                        safe($.current).currentAction = 0;
                                        $.current?.sprite?.sprite?.gotoAndStop?.(1);
                                        $.hurtThing($.current, 20);
                                        $.spawnExplosion($.current?.positionX, $.current?.positionY, 5);
                                        safe($.current).aimX = undefined;
                                        $.tmp2 = 0;
                                        _root.playSound("Monster_Roar_2.mp", 50);
                                    }
                                    break;
                                case 2:
                                    if ($.current?.hasBumped) {
                                        safe($.current).currentAction = 1;
                                        safe($.current).aimX = safe($.current).aimY = undefined;
                                    } else {
                                        safe($.current).velocityX *= 0.9;
                                        safe($.current).velocityY *= 0.9;
                                        safe($.current).velocityX += $.current?.aimX * 3.7;
                                        safe($.current).velocityY += $.current?.aimY * 3.7;
                                    }
                                    $.tmp2 = 6;
                                    break;
                                case 3:
                                    $.tmp1 = $.roomFrame - $.chubSpawnTimer;
                                    if ($.tmp1 > 0) {
                                        $.tmp2 = 9;
                                    } else {
                                        $.tmp2 = 3;
                                    }
                                    if ($.tmp1 > 20) {
                                        safe($.current).currentAction = 1;
                                    }
                            }
                            if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                                $.faceSideways(-$.current?.velocityX);
                                $.tmp1 = 2;
                            } else if ($.current?.velocityY > 0) {
                                $.tmp1 = 1;
                            } else {
                                $.tmp1 = 3;
                            }
                            if (!($.current?.sprite?.sprite?._currentframe > 12)) {
                                $.current?.sprite?.sprite?.gotoAndStop?.($.tmp1 + $.tmp2);
                            }
                        }
                        for ($.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.current?.trailX?.[0], $.current?.trailY?.[0], 1000); $.distance > 2; $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.current?.trailX?.[0], $.current?.trailY?.[0], 1000)) {
                            $.distance = 2 / $.distance;
                            $.current?.trailX?.unshift?.($.current?.trailX?.[0] + $.vectorX * $.distance);
                            $.current?.trailY?.unshift?.($.current?.trailY?.[0] + $.vectorY * $.distance);
                        }
                        if ($.current?.trailX?.length > 30) {
                            $.tmp2 = [];
                            $.tmp3 = [];
                            for ($.k = 0; $.k < 20; $.k++) {
                                safe($.tmp2)[$.k] = $.current?.trailX?.[$.k];
                                safe($.tmp3)[$.k] = $.current?.trailY?.[$.k];
                            }
                            safe($.current).trailX = new Array(20);
                            safe($.current).trailY = new Array(20);
                            for ($.k = 0; $.k < 20; $.k++) {
                                safe($.current?.trailX)[$.k] = $.tmp2?.[$.k];
                                safe($.current?.trailY)[$.k] = $.tmp3?.[$.k];
                            }
                        }
                        if ($.current?.championType == 8) {
                            safe($.current).velocityX *= 0.75;
                            safe($.current).velocityY *= 0.75;
                        } else if ($.current?.championType == 9) {
                            safe($.current).velocityX *= 0.86;
                            safe($.current).velocityY *= 0.86;
                        } else {
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                        }
                        if ($.roomFrame > 20 && eq($.chubSpawnTimer, $.roomFrame) && $.chubSegmentCount == 3) {
                            $.tmp1 = 5;
                            $.tmp2 = $.getTileAt($.current?.trailX?.[$.tmp1], $.current?.trailY?.[$.tmp1]);
                            $.getTilePosition($.tmp2);
                            if ($.bossVariant) {
                                $.tmp1 = 61;
                            } else if ($.current?.championType == 8) {
                                $.tmp1 = 30;
                            } else if ($.current?.championType == 9) {
                                $.tmp1 = 31;
                            } else {
                                $.tmp1 = 23;
                            }
                            if ($.tmp1 != 30) {
                                $.createThing($.vectorX, $.vectorY, 0, 0, 0, 0, $.tmp1);
                                _root.playSound("summonsound.wav", 100);
                            } else {
                                _root.playSound("summonsound.wav", 70);
                            }
                            $.other = $.createThing($.vectorX, $.vectorY, 0, 0, 0, 0, $.tmp1);
                            if ($.tmp1 == 30) {
                                safe($.other).splatColor = 30;
                                safe($.other).championType = 10;
                                safe($.other).passesThroughEnemies = true;
                                $.updateTint($.other);
                            }
                            $.vectorX -= $.current?.positionX;
                            $.vectorY -= $.current?.positionY;
                            safe($.other).velocityX += $.vectorX * 0.1;
                            safe($.other).velocityY += $.vectorY * 0.1;
                            $.other?.sprite?.sprite?.gotoAndStop?.(1);
                            $.tmp1 = 0;
                            if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                $.faceSideways($.vectorX);
                                $.tmp1 = 2;
                            } else if ($.vectorY > 0) {
                                $.tmp1 = 3;
                            } else {
                                $.tmp1 = 4;
                            }
                            $.current?.sprite?.sprite?.gotoAndStop?.($.tmp1);
                        }
                    }
            }
        };
        /**
         * One frame of `$.current` for Mom (45), the puddle of Lemon Mishap (33), 41, 44, 40, the mini-bosses (46 to 48, 50 to 52), 53
         * and the hook 222, then updateGluttonyVisGurdy() for the next kinds.
         */
        $.updateMomAndSins = function updateMomAndSins(): void {
            switch ($.current?.kind) {
                case Kind.Mom:
                    if ($.current?.sprite?._currentframe == 5) {
                        if ($.current?.sprite?.sprite?._currentframe == 5) {
                            _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 150);
                        }
                    }
                    safe($.current).isTangible = $.current?.sprite?._currentframe == 20 && $.current?.sprite?.sprite?._currentframe > 27 && $.current?.sprite?.sprite?._currentframe < 62 || $.current?.sprite?._currentframe == 19;
                    if ($.current?.sprite?._currentframe == 20 && $.current?.sprite?.sprite?._currentframe == 26 || $.current?.stompFrame == 3) {
                        safe($.current).stompFrame = 0;
                        safe($.current).damage = 300;
                        $.burstThing?.();
                        _root.playSound("Hellboss_Groundpound_" + random(2) + ".wav");
                    }
                    if ($.current?.weapon) {
                        if ($.current?.sprite?._currentframe == 20) {
                            if ($.current?.sprite?.sprite?._currentframe < 24) {
                                $.other = $.current?.linked;
                                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, 1000)! > 0) {
                                    safe($.current).velocityX -= $.vectorX * 0.03;
                                    safe($.current).velocityY -= $.vectorY * 0.03;
                                }
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 74) {
                                safe($.current).isFinished = true;
                            }
                        }
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                    } else {
                        safe($.momParts)[$.momPartCount] = $.current;
                        $.momPartCount++;
                        safe($.current).momPart = $.momPartCount;
                        if ($.current?.aimX > 0) {
                            safe($.current).positionX = $.current?.aimX;
                            safe($.current).positionY = $.current?.aimY;
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                        }
                        if ($.roomFrame < 20) {
                            if (eq($.current?.momPart, $.activeMomPart)) {
                                $.current?.sprite?.gotoAndStop?.(2);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(1);
                            }
                            if ($.activeMomPart == undefined && $.current?.momPart == 5) {
                                $.callIsaac();
                            }
                            $.lastMomAction = 3;
                        }
                        if ($.current?.sprite?._currentframe != 19) {
                            $.playNextFrame();
                        }
                        if ($.current?.momPart == 3) {
                            if ($.momNextActionFrame - $.roomFrame < 0) {
                                $.tmp1 = random(3);
                                if ($.roomFrame < 50) {
                                    $.tmp1 = 0;
                                }
                                $.activeMomPart = -1;
                                if (!eq($.lastMomAction, $.tmp1)) {
                                    switch ($.tmp1) {
                                        case 0:
                                            _root.playSound("Mom_Vox_Grunt_" + random(4) + ".mp");
                                            $.momNextActionFrame = $.roomFrame + 80;
                                            for ($.i of keys($.momParts)) {
                                                if ($.i != 2) {
                                                    $.other = $.momParts?.[$.i];
                                                    if (either($.getAlignedDistance($.other?.positionX, $.other?.positionY, $.player?.positionX, $.player?.positionY, 100), $.getDistanceWithin($.other?.positionX, $.other?.positionY, $.player?.positionX, $.player?.positionY, 75))) {
                                                        $.activeMomPart = $.i;
                                                    }
                                                }
                                            }
                                            if ($.activeMomPart > -1 && $.roomFrame > 50) {
                                                $.momParts?.[$.activeMomPart]?.sprite?.gotoAndStop?.(5);
                                            } else {
                                                $.current?.sprite?.gotoAndStop?.(20);
                                                safe($.current)._visible = true;
                                                if ($.roomFrame < 50) {
                                                    safe($.current).aimX = $.current?.positionX;
                                                    safe($.current).aimY = $.current?.positionY;
                                                } else {
                                                    safe($.current).aimX = $.player?.positionX;
                                                    safe($.current).aimY = $.player?.positionY;
                                                }
                                            }
                                            break;
                                        case 1:
                                            if ($.lastEnemyCount < 8) {
                                                $.momNextActionFrame = $.roomFrame + 45;
                                                $.j = 0;
                                                while ($.j < random(3) + 2 && $.lastEnemyCount < 8 + random(2)) {
                                                    $.i = random(5);
                                                    if ($.i != 2) {
                                                        $.j++;
                                                        $.lastEnemyCount++;
                                                        $.momParts?.[$.i]?.sprite?.gotoAndStop?.(random(2) + 3);
                                                    }
                                                }
                                            }
                                            break;
                                        case 2:
                                            $.callIsaac();
                                    }
                                    $.lastMomAction = $.tmp1;
                                }
                            }
                            if ($.current?.sprite?._currentframe < 20) {
                                safe($.current)._visible = false;
                            }
                        } else {
                            if ($.current?.sprite?._currentframe == 3 || $.current?.sprite?._currentframe == 4) {
                                if ($.current?.sprite?.sprite?._currentframe == 3) {
                                    $.tmp1 = [10, 11, 12, 14, 15, 16, 18, 21, 23, 24, 25.5, 26];
                                    $.vectorX = $.current?.positionX - 320;
                                    $.vectorY = $.current?.positionY - 280;
                                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                    $.distance = 18 / $.distance;
                                    $.vectorX *= $.distance;
                                    $.vectorY *= $.distance;
                                    $.tmp2 = random($.tmp1?.length);
                                    $.createThing($.current?.positionX - $.vectorX, $.current?.positionY - $.vectorY, 0, -$.vectorX, -$.vectorY, 0, $.tmp1?.[$.tmp2]);
                                    _root.playSound("summonsound.wav", $.tmp2 * 5 + 80);
                                }
                            }
                            if ($.current?.sprite?._currentframe == 5) {
                                $.other = $.momParts?.[2];
                                if ($.current?.sprite?.sprite?._currentframe > 45) {
                                    $.other?.sprite?.gotoAndStop?.(18);
                                } else if ($.current?.sprite?.sprite?._currentframe > 3) {
                                    safe($.other).stompFrame = $.current?.sprite?.sprite?._currentframe;
                                    $.other?.sprite?.gotoAndStop?.(19);
                                    $.vectorX = $.current?.positionX - 320;
                                    $.vectorY = $.current?.positionY - 280;
                                    $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                    $.distance = 60 / $.distance;
                                    safe($.other).positionX = safe($.other).aimX = $.current?.positionX - $.vectorX * $.distance;
                                    safe($.other).positionY = safe($.other).aimY = $.current?.positionY - $.vectorY * $.distance;
                                }
                            }
                            safe($.current).isTangible = $.current?.sprite?._currentframe != 1;
                            if (!($.current?.aimX > 0)) {
                                for ($.k of keys($.doors)) {
                                    $.other = $.doors?.[$.k];
                                    if ($.getDistanceWithin($.other?._x, $.other?._y, $.current?.positionX, $.current?.positionY, 50)) {
                                        safe($.current).aimX = $.other?._x;
                                        safe($.current).aimY = $.other?._y;
                                        safe($.current?.sprite)._rotation = $.other?._rotation + 90;
                                        safe($.other)._visible = false;
                                    }
                                }
                            }
                        }
                    }
                    break;
                case Kind.Puddle:
                    $.current?.sprite?.nextFrame?.();
                    $.harmfulPuddle = $.current;
                    break;
                case Kind.Knight:
                    $.faceSideways($.current?.velocityX, $.current?.sprite?.sprite);
                    if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                        if ($.current?.velocityX > 0) {
                            $.tmp1 = 2;
                        } else {
                            $.tmp1 = 4;
                        }
                        $.current?.sprite?.sprite?.gotoAndStop?.(2);
                    } else {
                        if ($.current?.velocityY > 0) {
                            $.tmp1 = 1;
                        } else {
                            $.tmp1 = 3;
                        }
                        $.current?.sprite?.sprite?.gotoAndStop?.(1);
                    }
                    $.current?.sprite?.variantSprite?.headPicture?.gotoAndStop?.($.tmp1);
                case Kind.Poky:
                    if ($.current?.kind == Kind.Poky && $.lastEnemyCount == 0 && $.roomFrame > 80) {
                        safe($.current).isEnding = true;
                    }
                    $.markTile($.current);
                    if (!$.current?.chargeState) {
                        if ($.current?.kind == Kind.Poky) {
                            $.runStraight(1);
                        } else {
                            $.runStraight(0.75 + $.current?.variant * 0.25);
                        }
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                        if (($.roomFrame + $.current?.index) % 3 == 0) {
                            safe($.current).chargeState = $.tryStartCharge();
                            if ($.current?.variant == 2 && $.current?.chargeState) {
                                safe($.current).aimX *= 1.65;
                                safe($.current).aimY *= 1.65;
                            }
                        }
                    }
                    if ($.current?.chargeState) {
                        if ($.current?.hasBumped) {
                            safe($.current).chargeState = false;
                            safe($.current).aimX = safe($.current).aimY = undefined;
                        } else {
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                            safe($.current).velocityX += $.current?.aimX;
                            safe($.current).velocityY += $.current?.aimY;
                            $.getTilePosition($.current?.tileIndex);
                            if ($.current?.kind == Kind.Poky) {
                                $.tmp1 = 5;
                                if (Math.abs($.current?.aimX) > Math.abs($.current?.aimY)) {
                                    safe($.current).positionY *= 0.5;
                                    safe($.current).positionY += $.vectorY * 0.5;
                                    if ($.current?.kind == Kind.Poky) {
                                        safe($.current).velocityY *= 0.5;
                                    }
                                } else {
                                    safe($.current).positionX *= 0.5;
                                    safe($.current).positionX += $.vectorX * 0.5;
                                    if ($.current?.kind == Kind.Poky) {
                                        safe($.current).velocityX *= 0.5;
                                    }
                                }
                            } else if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                                safe($.current).positionY *= 0.9;
                                safe($.current).positionY += $.vectorY * 0.1;
                            } else {
                                safe($.current).positionX *= 0.9;
                                safe($.current).positionX += $.vectorX * 0.1;
                            }
                        }
                    }
                    break;
                case Kind.Guts:
                    $.crawlAlongWalls(3);
                    safe($.current?.sprite?.sprite)._rotation += $.getVectorLength($.current?.velocityX, $.current?.velocityY) * 4;
                    safe($.current?.sprite?.shadow?.sprite)._rotation = $.current?.sprite?.sprite?._rotation;
                    if (($.roomFrame + $.current?.index) % 5 == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY + 5, 1 + random(10), Math.random() * 0.7);
                    }
                    break;
                case Kind.Lust:
                    $.faceSideways($.current?.velocityX);
                    $.showWalking();
                    if (Math.abs($.current?.velocityX) < Math.abs($.current?.velocityY)) {
                        $.current?.sprite?.body?.gotoAndStop?.(2);
                    } else {
                        $.current?.sprite?.body?.gotoAndStop?.(3);
                    }
                    safe($.current).velocityX *= 0.95;
                    safe($.current).velocityY *= 0.95;
                    if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000)) {
                        if ($.isWideLineClear($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY)) {
                            $.distance = 0.65 / $.distance;
                            safe($.current).velocityX -= $.vectorX * $.distance;
                            safe($.current).velocityY -= $.vectorY * $.distance;
                            safe($.current).tiletimer = safe($.current).gridimer = -3;
                        } else {
                            $.walkTo($.current, $.chaseTargetX, $.chaseTargetY, 1.2);
                        }
                    }
                    break;
                case Kind.Sloth:
                    safe($.current).velocityX *= 0.75;
                    safe($.current).velocityY *= 0.75;
                    $.showWalking();
                    $.playNextFrame();
                    if ($.current?.sprite?._currentframe < 3) {
                        $.faceSideways($.current?.velocityX);
                        $.runStraight(1);
                        if (random(50) == 0) {
                            if (random(2) == 0 && $.lastEnemyCount < 4) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(5);
                            }
                        }
                    } else {
                        $.faceSideways($.player?.positionX - $.current?.positionX);
                        if ($.current?.sprite?.sprite?._currentframe == 5) {
                            if ($.current?.sprite?._currentframe == 6) {
                                $.other = $.createThing($.current?.positionX + $.current?.sprite?._xscale * 0.3, $.current?.positionY, 0, 0, 0, 0, Kind.Charger);
                                _root.playSound("summonsound.wav", 80);
                                _root.playSound("Monster_Grunt_2_" + $.getGruntLetter() + ".mp", 100);
                                safe($.other).actsWhileAppearing = true;
                                safe($.other).chargeState = true;
                                safe($.other).aimX = $.current?.sprite?._xscale / 100;
                                safe($.other).aimY = 0;
                                safe($.current).passesThroughEnemies = true;
                            } else {
                                $.fireExplodingShot();
                                _root.playSound("heartout.wav", 70);
                            }
                        }
                    }
                    break;
                case Kind.Dople:
                    safe($.current).altState = Math.abs($.player?.positionX - 320) > Math.abs($.player?.positionY - 280) * 0.65;
                    safe($.current).velocityX *= 0.75;
                    safe($.current).velocityY *= 0.75;
                    if ($.current?.variant == 2) {
                        safe($.current).isFlying = true;
                    }
                    if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) > 2) {
                        if (Math.abs($.current?.velocityX) < Math.abs($.current?.velocityY)) {
                            if ($.current?.variant == 2) {
                                $.current?.sprite?.variantSprite?.body?.gotoAndStop?.(1);
                            } else {
                                $.current?.sprite?.variantSprite?.body?.gotoAndStop?.(2);
                            }
                        } else if ($.current?.variant == 2) {
                            $.current?.sprite?.variantSprite?.body?.gotoAndStop?.(2);
                        } else {
                            $.current?.sprite?.variantSprite?.body?.gotoAndStop?.(3);
                        }
                    } else {
                        $.current?.sprite?.variantSprite?.body?.gotoAndStop?.(1);
                    }
                    $.tmp1 = $.facingDirection;
                    $.tmp2 = $.tmp1 == 3 || $.tmp1 == 1;
                    if (!$.current?.altState && $.tmp2 || $.current?.altState && !$.tmp2) {
                        $.tmp1 += 2;
                        if ($.tmp1 > 4) {
                            $.tmp1 -= 4;
                        }
                    }
                    safe($.current).fire--;
                    if ($.player?.fire > $.lastPlayerFire) {
                        if (!($.current?.fire > 0)) {
                            $.tmp3 = 10;
                            $.vectorX = $.vectorY = 0;
                            switch ($.tmp1) {
                                case 1:
                                    $.vectorX = 0;
                                    $.vectorY = $.tmp3;
                                    break;
                                case 3:
                                    $.vectorX = 0;
                                    $.vectorY = -$.tmp3;
                                    break;
                                case 2:
                                    $.vectorX = $.tmp3;
                                    $.vectorY = 0;
                                    break;
                                case 4:
                                    $.vectorX = -$.tmp3;
                                    $.vectorY = 0;
                            }
                            if ($.current?.variant == 2) {
                                safe($.current).fire = 30;
                                $.shootPattern($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY, true);
                            } else {
                                $.shootPattern($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY);
                            }
                        }
                    }
                    $.lastPlayerFire = $.player?.fire;
                    if ($.shootPoseTimer > 8) {
                        $.tmp1 += 4;
                    }
                    $.current?.sprite?.variantSprite?.headPicture?.gotoAndStop?.($.tmp1);
                    if ($.current?.sprite?.variantSprite?.body != undefined) {
                        $.faceSideways($.current?.velocityX, $.current?.sprite?.variantSprite?.body);
                    }
                    $.playNextFrame();
                    safe($.current).aimX = $.current?.positionX;
                    safe($.current).aimY = $.current?.positionY;
                    safe($.current).positionX = 640 - $.player?.positionX;
                    safe($.current).positionY = 580 - $.player?.positionY;
                    safe($.current).velocityX = -$.player?.velocityX;
                    safe($.current).velocityY = -$.player?.velocityY;
                    break;
                case Kind.Envy:
                    $.tmp1 = 0.25 + $.current?.splitLevel * 0.1;
                    // BUG OF THE ORIGINAL: The thing is missing: `tier == 3` instead of `trg.tier == 3`. The room has no `tier`, so the
                    // condition is never true. Effect: The smallest parts of Envy keep the speed 0.25 + 3 * 0.1 = 0.55 instead of the 0.35
                    // that is meant here.
                    if ((settings.questionableFixes ? $.current?.splitLevel : $.tier) == 3) {
                        $.tmp1 = 0.35;
                    }
                    if ($.current?.velocityY > 0) {
                        $.tmp2 = $.tmp1;
                    } else {
                        $.tmp2 = -$.tmp1;
                    }
                    if ($.current?.velocityX > 0) {
                        $.tmp1 = $.tmp1;
                    } else {
                        $.tmp1 = -$.tmp1;
                    }
                    safe($.current).velocityX *= 0.9;
                    safe($.current).velocityY *= 0.9;
                    safe($.current).velocityX += $.tmp1;
                    safe($.current).velocityY += $.tmp2;
                    $.faceSideways($.current?.velocityX);
                    break;
                case Kind.Pride:
                    safe($.current).velocityX *= 0.75;
                    safe($.current).velocityY *= 0.75;
                    if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) < 1) {
                        $.current?.sprite?.body?.gotoAndStop?.(1);
                    } else if (Math.abs($.current?.velocityX) < Math.abs($.current?.velocityY)) {
                        $.current?.sprite?.body?.gotoAndStop?.(2);
                    } else {
                        $.current?.sprite?.body?.gotoAndStop?.(3);
                    }
                    $.faceSideways(-$.current?.velocityX);
                    $.playNextFrame();
                    if ($.current?.sprite?._currentframe < 3) {
                        $.runStraight(1);
                        if (random(50) == 0) {
                            if (random(2) == 0) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(5);
                            }
                        }
                    } else {
                        if ($.current?.sprite?._currentframe == 5) {
                            if (!($.current?.sprite?.sprite?._currentframe < 20) && !($.current?.sprite?.sprite?._currentframe > 37)) {
                                $.fireLaserAtAngle((0.25 + 0.5 * ($.roomFrame % 4)) * 3.141592653589793);
                            }
                        }
                        if ($.current?.sprite?.sprite?._currentframe == 5) {
                            if ($.current?.sprite?._currentframe == 6) {
                                $.bombRainTimer = 20;
                            }
                        }
                    }
                    break;
                case Kind.Greed:
                    safe($.current).velocityX *= 0.75;
                    safe($.current).velocityY *= 0.75;
                    $.showWalking();
                    if (Math.abs($.current?.velocityX) < Math.abs($.current?.velocityY)) {
                        $.current?.sprite?.body?.gotoAndStop?.(1);
                    } else {
                        $.current?.sprite?.body?.gotoAndStop?.(2);
                    }
                    $.faceSideways(-$.current?.velocityX);
                    $.playNextFrame();
                    if ($.current?.sprite?._currentframe < 3) {
                        $.runStraight(1);
                        if (random(50) == 0) {
                            if (random(3) == 0 && $.lastEnemyCount < 3) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(5);
                            }
                        }
                    } else {
                        if ($.current?.sprite?._currentframe == 5) {
                            $.faceSideways(100);
                            $.tmp1 = 10;
                            $.vectorX = $.current?.positionX - $.player?.positionX;
                            $.vectorY = $.current?.positionY - $.player?.positionY;
                            if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                $.vectorY = 0;
                                if ($.vectorX > 0) {
                                    $.vectorX = $.tmp1;
                                    $.tmp3 = 2;
                                } else {
                                    $.vectorX = -$.tmp1;
                                    $.tmp3 = 4;
                                }
                            } else {
                                $.vectorX = 0;
                                if ($.vectorY > 0) {
                                    $.tmp3 = 3;
                                    $.vectorY = $.tmp1;
                                } else {
                                    $.tmp3 = 1;
                                    $.vectorY = -$.tmp1;
                                }
                            }
                            if ($.current?.sprite?.sprite?._currentframe < 6) {
                                $.current?.sprite?.sprite?.headPicture?.gotoAndStop?.($.tmp3);
                            } else {
                                $.current?.sprite?.sprite?.headPicture?.gotoAndStop?.($.tmp3 + 4);
                            }
                        }
                        if ($.current?.sprite?.sprite?._currentframe == 5) {
                            if ($.current?.sprite?._currentframe == 6) {
                                if ($.lastEnemyCount == 1) {
                                    $.spawnAtFreeSpot($.current?.positionX - 50, $.current?.positionY, 0, Kind.Hopper);
                                    $.spawnAtFreeSpot($.current?.positionX + 50, $.current?.positionY, 0, Kind.Hopper);
                                } else {
                                    $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY - 50, 0, Kind.Hopper);
                                    $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY + 50, 0, Kind.Hopper);
                                }
                                _root.playSound("summonsound.wav", 120);
                            } else {
                                $.shootPattern($.current?.positionX, $.current?.positionY, -$.vectorX, -$.vectorY, true);
                            }
                        }
                    }
                    break;
                case Kind.Wrath:
                    safe($.current).velocityX *= 0.85;
                    safe($.current).velocityY *= 0.85;
                    $.showWalking();
                    if (Math.abs($.current?.velocityX) < Math.abs($.current?.velocityY)) {
                        $.current?.sprite?.body?.gotoAndStop?.(1);
                    } else {
                        $.current?.sprite?.body?.gotoAndStop?.(2);
                    }
                    $.faceSideways($.current?.velocityX);
                    $.playNextFrame();
                    if ($.current?.sprite?._currentframe < 3) {
                        if ($.current?.chargeState) {
                            if ($.current?.hasBumped) {
                                safe($.current).chargeState = false;
                                safe($.current).aimX = safe($.current).aimY = undefined;
                            } else {
                                safe($.current).velocityX *= 0.8;
                                safe($.current).velocityY *= 0.8;
                                safe($.current).velocityX += $.current?.aimX * 1.5;
                                safe($.current).velocityY += $.current?.aimY * 1.5;
                                $.getTilePosition($.current?.tileIndex);
                                if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                                    safe($.current).positionY *= 0.9;
                                    safe($.current).positionY += $.vectorY * 0.1;
                                } else {
                                    safe($.current).positionX *= 0.9;
                                    safe($.current).positionX += $.vectorX * 0.1;
                                }
                            }
                        } else if ($.current?.linked?.kind > 0) {
                            $.other = $.current?.linked;
                            if ($.other?.isEnding) {
                                safe($.current).linked = undefined;
                                safe($.current).aimX = undefined;
                            }
                            $.reach = 130;
                            if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, $.reach)) {
                                $.distance = Math.min(1, $.reach - $.distance) / $.distance * 0;
                                safe($.current).velocityX += $.vectorX * $.distance;
                                safe($.current).velocityY += $.vectorY * $.distance;
                                $.runStraight(1);
                                $.other = $.current?.linked;
                                $.tmp1 = ($.current?.positionX - $.current?.aimX) * ($.current?.positionX - $.other?.positionX);
                                $.tmp2 = ($.current?.positionY - $.current?.aimY) * ($.current?.positionY - $.other?.positionY);
                                if ($.tmp1 > 50 || $.tmp2 > 50) {
                                    safe($.current).velocityX *= 0.5;
                                    safe($.current).velocityY *= 0.5;
                                    safe($.current).aimX = undefined;
                                }
                            }
                        } else {
                            $.runStraight(1);
                            if (random(Math.max(60, $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 10000)!)) == 0) {
                                $.current?.sprite?.gotoAndStop?.(5);
                                safe($.current).aimX = 0;
                                safe($.current).aimY = 0;
                            } else {
                                safe($.current).tileIndex = $.getTileAt($.current?.positionX, $.current?.positionY);
                                if ($.tryStartCharge()) {
                                    if (random(2) == 0) {
                                        $.current?.sprite?.gotoAndStop?.(5);
                                    } else {
                                        safe($.current).chargeState = true;
                                    }
                                }
                            }
                        }
                    } else if ($.current?.sprite?._currentframe == 5 && $.current?.sprite?.sprite?._currentframe == 5) {
                        $.getTilePosition($.getTileAt($.current?.positionX, $.current?.positionY));
                        safe($.current).linked = $.createThing($.vectorX, $.vectorY, 0, $.current?.aimX * 10, $.current?.aimY * 10, 0, Kind.Bomb);
                        if ($.current?.aimX != 0 || $.current?.aimY != 0) {
                            safe($.current?.linked).hitsOnlyPlayer = true;
                        } else {
                            safe($.current?.linked).isTangible = false;
                        }
                        safe($.current).aimX = undefined;
                        safe($.current?.linked).isWrathBomb = true;
                    }
                    break;
                case Kind.Vis:
                    if (($.roomFrame + $.current?.index) % 5 == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY + 5, 1 + random(10), Math.random() * 0.7);
                    }
                case Kind.Gluttony:
                    $.markTile($.current);
                    if ($.current?.sprite?._currentframe < 3) {
                        $.runStraight(0.7);
                        $.showWalking();
                        $.faceSideways($.current?.velocityX);
                        if (($.roomFrame + $.current?.index) % 3 == 0) {
                            $.tmp1 = true;
                            if ($.current?.kind == Kind.Gluttony) {
                                $.tmp1 = random(10) == 0;
                                if (random(7) == 0) {
                                    $.tmp1 = true;
                                    if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 70 + random(130))) {
                                        $.tmp1 = false;
                                        $.current?.sprite?.gotoAndStop?.(8);
                                    }
                                }
                            }
                            if ($.tmp1) {
                                if ($.getAlignedDistance($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 400)) {
                                    if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                        $.tmp1 = 5;
                                        $.faceSideways(-$.vectorX);
                                    } else if ($.vectorY > 0) {
                                        $.tmp1 = 7;
                                    } else {
                                        $.tmp1 = 6;
                                    }
                                    $.current?.sprite?.gotoAndStop?.($.tmp1);
                                    safe($.current).aimX = -$.vectorX;
                                    safe($.current).aimY = -$.vectorY;
                                }
                            }
                        }
                    } else {
                        $.playNextFrame();
                        if ($.current?.sprite?._currentframe == 8) {
                            if ($.current?.sprite?.sprite?._currentframe == 14) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 8, true);
                            }
                        } else if ($.current?.sprite?.sprite?._currentframe > 29 && $.current?.sprite?.sprite?._currentframe < 81) {
                            $.fireLaser($.current);
                        }
                        if ($.current?.sprite?._currentframe < 3) {
                            safe($.current).aimX = undefined;
                        }
                    }
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    break;
                case Kind.Gurdy:
                    $.hasGurdy = true;
                    for ($.k of keys($.things)) {
                        $.other = $.things?.[$.k];
                        if ($.other?.hasFlyMovement) {
                            $.reach = 80;
                            if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, $.reach)) {
                                $.distance = -($.reach - $.distance) * 0.03 / $.distance;
                                safe($.other).velocityX += $.vectorX * $.distance;
                                safe($.other).velocityY += $.vectorY * $.distance;
                            }
                        }
                    }
                    $.playNextFrame();
                    if ($.current?.sprite?._currentframe == 1) {
                        safe($.current).isIdle = !$.current?.isIdle;
                        if ($.current?.isIdle) {
                            if ($.playerTookDamage) {
                                $.current?.sprite?.gotoAndStop?.(5);
                                $.playerTookDamage = false;
                            } else {
                                $.current?.sprite?.gotoAndStop?.(6 + random(2));
                            }
                        } else if (random(3) != 0 && $.player?.positionY > 200 && $.lastEnemyCount < 8 && $.current?.championType != 11) {
                            $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 10000);
                            if (Math.abs($.vectorX) > Math.abs($.vectorY) || $.vectorY > 0) {
                                if ($.vectorX > 0) {
                                    $.tmp1 = 10;
                                } else {
                                    $.tmp1 = 11;
                                }
                            } else {
                                $.tmp1 = 9;
                            }
                            $.current?.sprite?.gotoAndStop?.($.tmp1);
                        } else if ($.lastEnemyCount < 14) {
                            $.tmp1 = [8, 12, 13];
                            $.current?.sprite?.gotoAndStop?.($.tmp1?.[random($.tmp1?.length)]);
                            if ($.lastEnemyCount > 15) {
                                $.current?.sprite?.gotoAndStop?.(13);
                            }
                        } else {
                            safe($.current).isIdle = true;
                        }
                    }
                    if ($.current?.sprite?.sprite?.actsNow) {
                        switch ($.current?.sprite?._currentframe) {
                            case 8:
                                $.createThing($.current?.positionX + 60, $.current?.positionY - 25, 0, 10, 0, 0, Kind.Pooter);
                                _root.playSound("summonsound.wav", 70);
                                _root.playSound("Boss_Bug_Hiss.mp", 100);
                                break;
                            case 12:
                                $.other = $.createThing($.current?.positionX + 40, $.current?.positionY - 65, 0, 0, -20, 0, Kind.AttackFly);
                                $.third = $.createThing($.current?.positionX - 40, $.current?.positionY - 65, 0, 0, -20, 0, Kind.AttackFly);
                                _root.playSound("summonsound.wav", 100);
                                _root.playSound("Boss_Lite_HIss.mp", 100);
                                safe($.other).diesOnContact = true;
                                safe($.third).diesOnContact = true;
                                safe($.other).hp -= 2;
                                safe($.third).hp -= 2;
                                break;
                            case 13:
                                $.other = $.createThing($.current?.positionX + 42, $.current?.positionY + 45, 0, 0, 0, 0, Kind.Boil);
                                $.third = $.createThing($.current?.positionX - 42, $.current?.positionY + 45, 0, 0, 0, 0, Kind.Boil);
                                _root.playSound("summonsound.wav", 120);
                                safe($.other).belongsToBoss = true;
                                safe($.third).belongsToBoss = true;
                                break;
                            case 9:
                                $.shootPattern($.current?.positionX + $.getRandomOffset() * 30, $.current?.positionY - 20, $.getRandomOffset() * 3, 10, true);
                                _root.playSound("Boss_Lite_Gurgle.mp", 100);
                                break;
                            case 10:
                                $.shootPattern($.current?.positionX + 13, $.current?.positionY - 18 - $.getRandomOffset() * 30, -10, 1 + $.getRandomOffset() * 3, true);
                                _root.playSound("Boss_Gurgle_Roar.mp", 100);
                                break;
                            case 11:
                                $.shootPattern($.current?.positionX - 13, $.current?.positionY - 18 - $.getRandomOffset() * 30, 10, 1 + $.getRandomOffset() * 3, true);
                                _root.playSound("Boss_Gurgle_Roar.mp", 100);
                        }
                        safe($.current?.sprite?.sprite).actsNow = false;
                    }
                    safe($.current).positionX = $.current?.aimX;
                    safe($.current).positionY = $.current?.aimY;
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
            }
        };
        /**
         * Tries one random point around `$.current` and, if it is far enough from Isaac and on a free tile, writes the middle of that
         * tile to aimX, aimY; otherwise nothing changes and the caller tries again in the next frame. Without mode the point must be out
         * of line and more than 200 away (kind 38 with variant 2: 100 to 230 away), with true 130 to 1000 away, with 2 between 180 and
         * 700 away. The parameter is reused for the result of the test and for the tile.
         */
        $.chooseTeleportTarget = function chooseTeleportTarget(mode: any): void {
            if (mode == 2) {
                $.tmp2 = 120 + Math.random() * 80;
            } else {
                $.tmp2 = 250 * Math.random() + 60;
            }
            $.tmp1 = $.current?.positionX + $.getRandomVectorPart($.tmp2);
            $.tmp2 = $.current?.positionY + $.getRandomVectorPart();
            if (mode == 2) {
                mode = $.getDistanceWithin($.tmp1, $.tmp2, $.player?.positionX, $.player?.positionY, 700)!;
                if (mode) {
                    mode = mode > 180;
                }
            } else if (!mode) {
                mode = !$.getAlignedDistance($.tmp1, $.tmp2, $.player?.positionX, $.player?.positionY, 400) && !$.getDistanceWithin($.tmp1, $.tmp2, $.player?.positionX, $.player?.positionY, 200);
            } else {
                mode = $.getDistanceWithin($.tmp1, $.tmp2, $.player?.positionX, $.player?.positionY, 300)!;
                mode = mode > 130 && mode < 1000;
            }
            if (mode) {
                mode = $.getTileAt($.tmp1, $.tmp2);
                if ($.tileValues?.[mode] < 0.5) {
                    $.getTilePosition(mode);
                    safe($.current).aimX = $.vectorX;
                    safe($.current).aimY = $.vectorY;
                }
            }
        };
        /**
         * One frame of Gemini, Steven and Blighted Ovum (79). `altState` marks the small brother, who is created by the big one in its
         * first frame and hangs on it until the big one dies. Afterwards it calls updateHeartLokiPeepDuke for the next bosses, whatever
         * the kind is.
         */
        $.updateGemini = function updateGemini(): void {
            switch ($.current?.kind) {
                case Kind.Gemini:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    if ($.current?.championType) {
                        safe($.current).velocityX *= 0.92;
                        safe($.current).velocityY *= 0.92;
                    }
                    if ($.current?.altState) {
                        safe($.current).ignoresWalls = true;
                        $.other = $.current?.linked;
                        if ($.other?.isEnding || $.bossVariant && $.other?.hp < 60 || $.current?.isDetached) {
                            safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                            safe($.current).positionY = Math.min(410, Math.max(170, $.current?.positionY));
                            if (!$.current?.isDetached) {
                                safe($.current).isDetached = true;
                                _root.playSound("Cute_Grunt_" + random(3) + ".mp", 100);
                            }
                            for ($.i = 0; $.i < 19; $.i++) {
                                $.third = $.other?.["n" + $.i as `n${number}`];
                                safe($.third)._visible = false;
                            }
                            if (!($.current?.sprite?._currentframe > 9)) {
                                $.current?.sprite?.gotoAndStop?.(9);
                                safe($.current).mass = 8;
                            }
                            safe($.current).velocityX /= 0.85;
                            safe($.current).velocityY /= 0.85;
                            $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                            $.distance = 0.5 / $.distance;
                            safe($.current).velocityX -= $.vectorX * $.distance;
                            safe($.current).velocityY -= $.vectorY * $.distance;
                            $.faceSideways(-$.current?.velocityX);
                        } else {
                            $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                            $.distance = 0.25 / $.distance;
                            safe($.current).velocityX -= $.vectorX * $.distance;
                            safe($.current).velocityY -= $.vectorY * $.distance;
                            $.playNextFrame();
                            if (!($.current?.sprite?._currentframe > 6)) {
                                $.current?.sprite?.gotoAndStop?.(7);
                            }
                            $.updateAimedAttack(300, 5);
                        }
                    } else {
                        if ($.current?.linked == undefined && $.roomFrame < 80) {
                            safe($.current).fire = 0;
                            safe($.current).linked = $.createThing($.current?.positionX, $.current?.positionY - 8, 0, 0, 0, 0, $.current?.kind);
                            $.other = $.current?.linked;
                            safe($.other).frame = -100;
                            safe($.other).altState = true;
                            safe($.other).passesThroughEnemies = true;
                            safe($.other).linked = $.current;
                            if (!$.bossVariant && $.current?.championType != 3) {
                                for ($.i = 0; $.i < 17; $.i++) {
                                    $.third = $.current?.attachMovie?.("necksegment2", "n" + $.i, $.i);
                                }
                            }
                        }
                        if ($.current?.fire == 0) {
                            safe($.current).chaseSpeed = 1.4;
                            if (random(60) == 0) {
                                safe($.current).fire++;
                                _root.playSound("Monster_Yell_B_" + random(2) + ".mp", 100);
                            }
                            $.current?.sprite?.gotoAndStop?.(1);
                        } else {
                            safe($.current).fire++;
                            if ($.current?.fire > 0) {
                                $.current?.sprite?.gotoAndStop?.(2);
                                safe($.current).chaseSpeed += 0.04;
                                safe($.current).chaseSpeed *= 0.98;
                                if ($.current?.fire > 100) {
                                    safe($.current).fire = -100;
                                }
                            } else {
                                $.current?.sprite?.gotoAndStop?.(5);
                                safe($.current).chaseSpeed = 0;
                            }
                        }
                        $.walkTo($.current, $.chaseTargetX, $.chaseTargetY, $.current?.chaseSpeed);
                        $.tmp1 = 0;
                        if ($.bossVariant) {
                            $.tmp1 = 3;
                        }
                        if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) > 3) {
                            if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                                $.current?.sprite?.body?.gotoAndStop?.(3 + $.tmp1);
                            } else {
                                $.current?.sprite?.body?.gotoAndStop?.(2 + $.tmp1);
                            }
                            $.faceSideways($.current?.velocityX);
                        } else {
                            $.current?.sprite?.body?.gotoAndStop?.(1 + $.tmp1);
                        }
                        $.other = $.current?.linked;
                        if (eq($.current?.kind, $.other?.kind) && $.current?.championType != 3) {
                            $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, 1000);
                            $.tmp3 = 76;
                            if ($.bossVariant) {
                                if ($.distance > 0 && !$.other?.isDetached) {
                                    $.tmp2 = ($.distance - 20) / $.distance * 0.1;
                                    safe($.other).velocityX += $.vectorX * $.tmp2;
                                    safe($.other).velocityY += $.vectorY * $.tmp2;
                                }
                            } else if ($.distance > $.tmp3) {
                                $.tmp2 = ($.distance - $.tmp3) / $.distance * 0.01;
                                safe($.other).velocityX += $.vectorX * $.tmp2;
                                safe($.other).velocityY += $.vectorY * $.tmp2;
                            }
                            $.tmp3 += 120;
                            for ($.i = 0; $.i < 19; $.i++) {
                                $.third = $.current?.["n" + $.i as `n${number}`];
                                $.tmp1 = (16 - $.i) / 18;
                                safe($.third)._x = -$.vectorX * $.tmp1 - 6;
                                $.tmp2 = Math.abs($.i - 9) * 0.5;
                                $.tmp2 = 16 - $.tmp2 * $.tmp2;
                                $.tmp2 *= Math.max(0, $.tmp3 - $.distance) / $.tmp3;
                                safe($.third)._y = -$.vectorY * $.tmp1 - 35 + $.tmp2 * 1.5 + $.i * 0.8;
                                safe($.third)._visible = true;
                                if ($.vectorY < 0) {
                                    $.third?.swapDepths?.(60 - $.i);
                                } else {
                                    $.third?.swapDepths?.(3 + $.i);
                                }
                            }
                            safe($.current?.n18)._visible = false;
                        } else {
                            for ($.i = 0; $.i < 19; $.i++) {
                                $.third = $.current?.["n" + $.i as `n${number}`];
                                safe($.third)._visible = false;
                            }
                        }
                    }
                    break;
                case Kind.MomsHeart:
                    $.momsHeart = $.current;
                    safe($.current).passesThroughEnemies = true;
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    safe($.current).positionX = $.current?.aimX;
                    safe($.current).positionY = $.current?.aimY;
                    $.tmp3 = Math.min(3, 4 - Math.round($.current?.hp / $.healthByKind?.[$.current?.kind] * 3 + 0.45));
                    if ($.heartPhase == 3) {
                        const arg1 = Math.random() * 0.5 + 0.2;
                        const arg2 = $.current?.positionY + $.getRandomVectorPart(Math.random() * Math.random() * 200) + 8;
                        $.drawStain($.current?.positionX + $.getRandomVectorPart() * 2, arg2, 1 + random(10), arg1);
                    }
                    if (!eq($.heartPhase, $.tmp3)) {
                        $.heartPhase = $.tmp3;
                    }
                    if ($.current?.sprite?._currentframe != 5 && ($.current?.sprite?._currentframe != 4 || $.current?.sprite?.sprite?._currentframe > 30)) {
                        $.current?.sprite?.gotoAndStop?.($.heartPhase);
                        if (safe($.current).retreatTimer-- < 0 && $.heartPhase != 3) {
                            $.current?.sprite?.gotoAndStop?.(5);
                            _root.playSound("heartin.wav");
                        }
                    } else if ($.current?.sprite?._currentframe == 5 || $.heartPhase == 3) {
                        if ($.current?.fire < 40) {
                            safe($.current).retreatTimer = 100;
                            $.current?.sprite?.gotoAndStop?.(4);
                            _root.playSound("heartout.wav");
                            _root.playSound("Mom_Vox_Filtered_Isaac_" + random(3) + ".mp");
                        }
                    }
                    safe($.current).isTangible = $.current?.sprite?._currentframe != 5 && ($.current?.sprite?._currentframe != 4 || $.current?.sprite?.sprite?._currentframe > 5);
                    if ($.lastEnemyCount < 2) {
                        safe($.current).fire--;
                    }
                    switch ($.heartPhase) {
                        case 3:
                            if (random(2) == 0 && $.roomFrame % 23 == 0) {
                                $.fireExplodingShot(true, true);
                            }
                    }
                    if ($.current?.fire < 0) {
                        if (!eq($.lastHeartPhase, $.heartPhase)) {
                            safe($.current).waveIndex = 0;
                        }
                        $.tmp5 = _root.unlocks?.[Unlock.ItLives];
                        if ($.tmp5) {
                            switch ($.heartPhase) {
                                case 1:
                                    $.tmp2 = [60, 55, 20, 19];
                                    break;
                                case 2:
                                    $.tmp2 = [41, 59, 67, 28];
                                    break;
                                case 3:
                                    $.tmp2 = [61, 24, 14, 23];
                            }
                        } else {
                            switch ($.heartPhase) {
                                case 1:
                                    $.tmp2 = [60, 59, 24];
                                    break;
                                case 2:
                                    $.tmp2 = [55, 24, 27.4];
                                    break;
                                case 3:
                                    $.tmp2 = [25.5, 61, 14];
                            }
                        }
                        $.tmp2 = $.tmp2?.[$.current?.waveIndex];
                        if ($.tmp2 == 60 && $.roomFrame < 100) {
                            $.tmp1 = 180;
                        } else {
                            $.tmp1 = 40;
                        }
                        _root.playSound("summonsound.wav", 100 + $.heartPhase * 10);
                        $.createThing($.current?.positionX + $.tmp1, $.current?.positionY, 0, 0, 0, 0, $.tmp2);
                        if ($.tmp2 != 20 && $.tmp2 != 67) {
                            $.createThing($.current?.positionX - $.tmp1, $.current?.positionY, 0, 0, 0, 0, $.tmp2);
                            if ($.tmp2 == 19) {
                                $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + 30, 0, 0, 0, 0, $.tmp2);
                                $.createThing($.current?.positionX - $.tmp1, $.current?.positionY + 30, 0, 0, 0, 0, $.tmp2);
                                $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + 60, 0, 0, 0, 0, $.tmp2);
                                $.createThing($.current?.positionX - $.tmp1, $.current?.positionY + 60, 0, 0, 0, 0, $.tmp2);
                            } else if ($.tmp2 != 60 && $.tmp2 != 59 && $.tmp2 != 24 && $.tmp2 != 27.4 && $.tmp2 != 25.5) {
                                $.tmp1 *= 0.8;
                                if ($.tmp2 != 28) {
                                    $.createThing($.current?.positionX, $.current?.positionY + $.tmp1, 0, 0, 0, 0, $.tmp2);
                                }
                                $.createThing($.current?.positionX, $.current?.positionY - $.tmp1, 0, 0, 0, 0, $.tmp2);
                            }
                        }
                        safe($.current).fire = 75;
                        safe($.current).waveIndex++;
                        if ($.current?.waveIndex > 2 && !$.tmp5 || $.current?.waveIndex > 3 && $.tmp5) {
                            safe($.current).waveIndex = 0;
                        }
                        $.lastHeartPhase = $.heartPhase;
                    }
                    break;
                case Kind.Loki:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            $.wander();
                            if (random(40) == 0 && $.getAlignedDistance($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 300)) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            } else if (random(140) == 0) {
                                $.current?.sprite?.gotoAndStop?.(9);
                            } else if (random(100) == 0) {
                                $.current?.sprite?.gotoAndStop?.(7);
                            } else if (random(70) == 0 && $.lastEnemyCount < 3 + random(3)) {
                                $.current?.sprite?.gotoAndStop?.(8);
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == $.current?.sprite?.sprite?._totalframes - 1) {
                                $.current?.sprite?.gotoAndStop?.(6);
                                if ($.current?.aimX > 0) {
                                    safe($.current).positionX = $.current?.aimX;
                                    safe($.current).positionY = $.current?.aimY;
                                }
                            } else {
                                $.chooseTeleportTarget();
                            }
                            break;
                        case 8:
                            if ($.current?.sprite?.sprite?._currentframe == 22) {
                                $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.BoomFly);
                                _root.playSound("summonsound.wav");
                                safe($.other).passesThroughEnemies = true;
                            }
                            break;
                        case 9:
                            if ($.current?.sprite?.sprite?._currentframe == 26) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10, true);
                            }
                            break;
                        case 7:
                            if ($.current?.sprite?.sprite?._currentframe == 28) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10);
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 51) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10, 2);
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 77) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10);
                            }
                    }
                    break;
                case Kind.Peep:
                    $.playNextFrame();
                    $.peepBoss = $.current;
                    if ($.current?.championType == 12 && $.roomFrame % 13 == 0) {
                        $.other = $.createEffect("bloo", $.current?.positionX, $.current?.positionY);
                        safe($.other)._xscale *= 1.6;
                        safe($.other)._yscale = $.other?._xscale;
                        $.setTint($.other, 0.6, 1.5, 0.2, 100, 120, 0);
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            $.wander();
                            if (either($.current?.championType != 12, random(3) == 0)) {
                                if (random(23) == 0) {
                                    $.current?.sprite?.gotoAndStop?.(10);
                                }
                                if (random(20) == 0) {
                                    $.current?.sprite?.gotoAndStop?.(5 + random(2));
                                }
                            }
                            break;
                        case 11:
                            if ($.current?.sprite?.sprite?._currentframe == 28) {
                                $.shootRing($.current?.positionX, $.current?.positionY, 10, 12);
                                _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 100);
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 38) {
                                $.shootRing($.current?.positionX, $.current?.positionY, 10, 8);
                                _root.playSound("ForestBoss_Stomps" + random(3) + ".wav", 80);
                            }
                            break;
                        case 6:
                            if ($.current?.sprite?.sprite?._currentframe > 30 && $.current?.sprite?.sprite?._currentframe < 40) {
                                if ($.current?.sprite?.sprite?._currentframe == 31) {
                                    _root.playSound("Sink Drain Gurgle.wav", 100);
                                }
                                $.tmp1 = $.getRandomVectorPart(random(100));
                                $.tmp2 = $.getRandomVectorPart();
                                $.other = $.createEffect("bloo", $.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2);
                                safe($.other)._xscale *= 2;
                                safe($.other)._yscale = $.other?._xscale;
                                $.setTint($.other, 0.6, 1.5, 0.2, 100, 120, 0);
                            }
                            break;
                        case 10:
                            if ($.current?.sprite?.sprite?._currentframe == 30) {
                                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 10000);
                                if ($.distance > 0) {
                                    $.distance = 0.03333333333333333;
                                    safe($.current).velocityX = -$.vectorX * $.distance;
                                    safe($.current).velocityY = -$.vectorY * $.distance;
                                }
                            }
                    }
                    if (safe($.current).isTangible = ($.current?.sprite?._currentframe != 10 || $.current?.sprite?.sprite?._currentframe < 29) && ($.current?.sprite?._currentframe != 11 || $.current?.sprite?.sprite?._currentframe > 27)) {
                        if ($.current?.championType == 12) {
                            safe($.current).velocityX *= 0.8;
                            safe($.current).velocityY *= 0.8;
                        } else {
                            safe($.current).velocityX *= 0.6;
                            safe($.current).velocityY *= 0.6;
                        }
                    }
                    $.tmp3 = Math.min(3, 4 - Math.round($.current?.hp / $.healthByKind?.[$.current?.kind] * 3 + 0.45));
                    const arg3 = Math.random() * 0.5 + 0.2;
                    const arg4 = $.current?.positionY + $.getRandomVectorPart(random(20)) + 8;
                    $.drawStain($.current?.positionX + $.getRandomVectorPart() * 2, arg4, 21 + random(10), arg3);
                    if (!eq(_root.peepEyeState, $.tmp3) && $.roomFrame > 30 && $.current?.championType != 13 || $.current?.championType == 13 && _root.peepEyeState < 3) {
                        if ($.current?.championType == 13) {
                            _root.peepEyeState++;
                        }
                        $.tmp1 = $.getRandomVectorPart(30);
                        $.tmp2 = $.getRandomVectorPart();
                        _root.playSound("plop.wav");
                        $.other = $.createThing($.current?.positionX + $.tmp1, $.current?.positionY + $.tmp2, 0, $.tmp1 * 0.4, $.tmp2 * 0.4, 0, Kind.BoomFly);
                        safe($.other).altState = true;
                        safe($.other).frame = -100;
                        $.other?.sprite?.gotoAndStop?.(9);
                        safe($.other).hp *= 200;
                        safe($.other).isInvulnerable = true;
                    }
                    if ($.current?.championType != 13) {
                        _root.peepEyeState = $.tmp3;
                    }
                    break;
                case Kind.DukeOfFlies:
                    safe($.current).ignoresWalls = true;
                    $.dukeFlyDistance = 65 + Math.sin($.roomFrame * 0.02) * 5;
                    safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                    if ($.current?.positionX == 580) {
                        safe($.current).velocityX = -1;
                    }
                    if ($.current?.positionX == 60) {
                        safe($.current).velocityX = 1;
                    }
                    safe($.current).positionY = Math.min(410, Math.max(180, $.current?.positionY));
                    if ($.current?.positionY == 410) {
                        safe($.current).velocityY = -1;
                    }
                    if ($.current?.positionY == 180) {
                        safe($.current).velocityY = 1;
                    }
                    $.dukeOfFlies = $.current;
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    if ($.current?.velocityX > 0) {
                        $.vectorX = 1;
                    } else {
                        $.vectorX = -1;
                    }
                    if (!($.current?.velocityY < 0.1)) {
                        $.vectorY = 1;
                    } else {
                        $.vectorY = -1;
                    }
                    safe($.current).velocityX += $.vectorX * 0.4;
                    safe($.current).velocityY += $.vectorY * 0.4;
                    if ($.current?.championType == 6) {
                        safe($.current).velocityX *= 0.9;
                        safe($.current).velocityY *= 0.9;
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            if (random(40) == 0 && $.dukeFlyCount + $.lastEnemyCount < 9) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            } else if (random(70) == 0 && $.lastEnemyCount - $.dukeFlyCount * 0.5 < 5) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else if (either(random(45) == 0 && $.dukeFlyCount > 4 && $.lastEnemyCount - $.dukeFlyCount < 5 && $.current?.championType != 5, $.current?.championType == 5 && random(70) == 0)) {
                                $.current?.sprite?.gotoAndStop?.(7);
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 20) {
                                _root.playSound("Monster_Grunt_2_" + $.getGruntLetter() + ".mp", 100);
                                $.other = [];
                                $.tmp1 = 5;
                                const arg5 = $.createThing($.current?.positionX + $.tmp1 * 2, $.current?.positionY + 20, 0, 0, 0, 0, Kind.AttackFly);
                                $.other?.push?.(arg5);
                                const arg6 = $.createThing($.current?.positionX, $.current?.positionY + 20, 0, 0, 0, 0, Kind.AttackFly);
                                $.other?.push?.(arg6);
                                const arg7 = $.createThing($.current?.positionX - $.tmp1 * 2, $.current?.positionY + 20, 0, 0, 0, 0, Kind.AttackFly);
                                $.other?.push?.(arg7);
                                for ($.j of keys($.other)) {
                                    safe($.other?.[$.j]).diesOnContact = true;
                                    safe($.other?.[$.j]).orbitsDuke = true;
                                    safe($.other?.[$.j]).frame = -20;
                                }
                            }
                            break;
                        case 6:
                            if ($.current?.sprite?.sprite?._currentframe == 18) {
                                _root.playSound("Monster_Grunt_1_" + $.getGruntLetter() + ".mp", 100);
                                $.other = [];
                                $.tmp5 = 5;
                                if ($.current?.championType == 6) {
                                    const arg8 = $.createThing($.current?.positionX, $.current?.positionY + 20, 0, 0, 0, 0, Kind.Sucker);
                                    $.other?.push?.(arg8);
                                } else if ($.current?.championType == 5) {
                                    const arg9 = $.createThing($.current?.positionX, $.current?.positionY + 20, 0, 0, 0, 0, Kind.Moter);
                                    $.other?.push?.(arg9);
                                } else {
                                    const arg10 = $.createThing($.current?.positionX, $.current?.positionY + 20, 0, 0, 0, 0, Kind.AttackFly);
                                    $.other?.push?.(arg10);
                                }
                                for ($.j of keys($.other)) {
                                    safe($.other?.[$.j]).frame = -20;
                                    safe($.other?.[$.j]).diesOnContact = true;
                                    if (!$.current?.championType) {
                                        safe($.other?.[$.j]?.sprite)._xscale = safe($.other?.[$.j]?.sprite)._yscale = 125;
                                        safe($.other?.[$.j]).hp *= 1.8;
                                    }
                                }
                            }
                            break;
                        case 7:
                            if (safe($.current).releasesFlies = $.current?.sprite?.sprite?._currentframe == 17) {
                                if ($.current?.championType == 5) {
                                    $.shootRing($.current?.positionX, $.current?.positionY, 7, 8);
                                    safe($.current).releasesFlies = false;
                                }
                                _root.playSound("Monster_Grunt_4_" + $.getGruntLetter() + ".mp", 100);
                            }
                    }
                    $.dukeFlyCount = 0;
            }
        };
        /**
         * One frame of a stomping foot of Satan: jumps to Isaac while it is invisible, keeps 111 away from the other foot, sometimes
         * calls a leech and explodes on frame 26 of the stomp. The second foot (`third` set) hands its damage on to the first one and
         * ends the fight when that one has no health left.
         */
        $.updateSatanFoot = function updateSatanFoot(): void {
            safe($.current)._visible = $.current?.sprite?._currentframe != 1;
            if ($.current?.sprite?._currentframe < 8) {
                $.current?.sprite?.gotoAndStop?.(9);
                safe($.current).positionX = $.player?.positionX;
                safe($.current).positionY = $.player?.positionY;
                $.other = $.current?.linked;
                $.reach = 111;
                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, $.reach)) {
                    $.distance = ($.reach - $.distance) / $.distance;
                    $.vectorX *= $.distance;
                    $.vectorY *= $.distance;
                    safe($.current).positionX += $.vectorX;
                    safe($.current).positionY += $.vectorY;
                }
                if ($.lastEnemyCount < 4 && random(2) == 0) {
                    $.tmp1 = [55.3];
                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 200, $.tmp1?.[random($.tmp1?.length)]);
                }
                if (random(2) == 0) {
                    _root.playSound("satan stomp " + random(3) + ".mp3");
                }
            }
            if ($.current?.linked2 != undefined) {
                if ($.current?.hp < $.current?.maxHp) {
                    safe($.current?.linked2).hp -= $.current?.maxHp - $.current?.hp;
                    safe($.current).hp = $.current?.maxHp;
                    if ($.current?.linked2?.hp < 0) {
                        safe($.current?.linked2).isFinished = true;
                        safe($.current).isFinished = true;
                        $.killMom();
                    }
                }
            }
            safe($.current).isTangible = $.current?.sprite?._currentframe == 9 && $.current?.sprite?.sprite?._currentframe > 27 && $.current?.sprite?.sprite?._currentframe < 62;
            if ($.current?.sprite?._currentframe == 9 && $.current?.sprite?.sprite?._currentframe == 26) {
                safe($.current).damage = 300;
                $.burstThing?.();
                _root.playSound("Hellboss_Groundpound_" + random(2) + ".wav");
            }
        };
        /**
         * Runs the functions of the other bosses first (Gemini, heart, Loki, Peep, Duke, Satan, horsemen, Scolex) and then handles Death
         * with his scythes and his horse (66), War and Conquest (65) and The Fallen and Krampus (81).
         */
        $.updateBosses = function updateBosses(): void {
            $.updateGemini();
            switch ($.current?.kind) {
                case Kind.Death:
                    $.blackBloodMode = true;
                    if (!$.current?.isScythe) {
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                    }
                    $.playNextFrame();
                    if ($.current?.isScythe) {
                        if (!$.current?.phaseStarted) {
                            $.faceSideways($.player?.positionX - $.current?.positionX);
                            safe($.current).phaseStarted = true;
                            $.current?.sprite?.gotoAndStop?.(12);
                            safe($.current).launchFrame = $.roomFrame - $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000)! * 0.1 + 80;
                        } else if ($.current?.sprite?._currentframe < 11) {
                            $.current?.sprite?.gotoAndStop?.(13);
                        }
                    } else if ($.current?.isHorse) {
                        $.current?.sprite?.gotoAndStop?.(8);
                        if ($.current?.hp + 40 > $.deathBoss?.hp) {
                            safe($.current).hp--;
                        }
                    } else if (($.current?.phaseStarted || $.current?.hp / $.healthByKind?.[$.current?.kind] < 0.5) && $.current?.sprite?._currentframe < 7) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                        $.deathBoss = $.current;
                        if (!$.current?.phaseStarted) {
                            $.faceSideways($.player?.positionX - $.current?.positionX);
                            safe($.current).phaseStarted = true;
                            $.current?.sprite?.gotoAndStop?.(7);
                        } else {
                            $.current?.sprite?.gotoAndStop?.(9);
                        }
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 13:
                            safe($.current).velocityX *= 0.975;
                            safe($.current).velocityY *= 0.975;
                            if ($.current?.altState) {
                                if ($.current?.launchFrame > $.roomFrame) {
                                    $.vectorX = $.vectorY = 0;
                                    $.current?.sprite?.sprite?.gotoAndStop?.(1);
                                } else {
                                    if ($.current?.launchFrame < $.roomFrame - 180) {
                                        safe($.current).isFinished = true;
                                    }
                                    if (!$.current?.hasAimed) {
                                        safe($.current).hasAimed = true;
                                        $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                                        $.distance = 0.75 / $.distance;
                                        $.vectorX *= $.distance;
                                        $.vectorY *= $.distance;
                                        safe($.current).aimX = $.vectorX;
                                        safe($.current).aimY = $.vectorY;
                                    } else {
                                        $.vectorX = $.current?.aimX;
                                        $.vectorY = $.current?.aimY;
                                    }
                                }
                            } else {
                                $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                                $.distance = 0.5 / $.distance;
                                $.vectorX *= $.distance;
                                $.vectorY *= $.distance;
                            }
                            safe($.current).velocityX -= $.vectorX;
                            safe($.current).velocityY -= $.vectorY;
                            break;
                        case 10:
                            if ($.current?.sprite?.sprite?._currentframe == 16) {
                                $.vectorX = $.getRandomVectorPart(10);
                                $.vectorY = $.getRandomVectorPart();
                                $.createThing($.current?.positionX + $.vectorX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, Kind.Knight);
                                $.createThing($.current?.positionX - $.vectorX, $.current?.positionY - $.vectorY, 0, 0, 0, 0, Kind.Knight);
                                _root.playSound("summonsound.wav", 120);
                                _root.playSound("Monster_Grunt_5.mp", 100);
                            }
                            break;
                        case 9:
                            $.wander();
                            if (random(90) == 0 && $.lastEnemyCount < 3) {
                                $.current?.sprite?.gotoAndStop?.(10);
                            }
                            break;
                        case 1:
                        case 2:
                            $.wander();
                            $.tmp1 = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                            if (random(90) == 0 && $.lastEnemyCount < 2 + random(2)) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            } else if (random(180) == 0 && !($.playerSlowTimer > -100)) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else if (random(100) == 0 && $.lastEnemyCount < 5) {
                                $.current?.sprite?.gotoAndStop?.(14);
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 20) {
                                _root.playSound("Monster_Grunt_5.mp", 100);
                                _root.playSound("summonsound.wav", 120);
                                for ($.i = 0; $.i < 1.9; $.i++) {
                                    $.other = $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 250 + random(100), Kind.Death);
                                    // BUG OF THE ORIGINAL: `trg.yp`, the height of Death, instead of `trg2.yp`, that of the scythe. Effect:
                                    // A scythe can appear right on Isaac, and others are taken away although they are far from him.
                                    if ($.getDistanceWithin($.other?.positionX, settings.questionableFixes ? $.other?.positionY : $.current?.positionY, $.player?.positionX, $.player?.positionY, 150)) {
                                        safe($.other).isFinished = true;
                                        safe($.other).isScythe = true;
                                        safe($.other)._visible = false;
                                        safe($.other).isTangible = false;
                                        safe($.current).passesThroughEnemies = true;
                                        $.i -= 0.95;
                                    } else {
                                        safe($.other).isScythe = true;
                                        safe($.other).actsWhileAppearing = true;
                                        $.other?.sprite?.gotoAndStop?.(12);
                                        safe($.other).hp = 15;
                                    }
                                    safe($.current).passesThroughEnemies = true;
                                }
                            }
                            break;
                        case 6:
                            if ($.current?.sprite?.sprite?._currentframe == 22) {
                                $.playerSlowTimer = 100;
                                _root.itemOverlay?.gotoAndStop?.(7);
                            }
                            break;
                        case 14:
                            if ($.current?.sprite?.sprite?._currentframe == 18) {
                                $.other = [];
                                const arg1 = $.createThing(20, $.current?.positionY, 0, 0, 0, 0, Kind.Death);
                                $.other?.push?.(arg1);
                                const arg2 = $.createThing(620, $.current?.positionY, 0, 0, 0, 0, Kind.Death);
                                $.other?.push?.(arg2);
                                const arg3 = $.createThing($.current?.positionX, 120, 0, 0, 0, 0, Kind.Death);
                                $.other?.push?.(arg3);
                                const arg4 = $.createThing($.current?.positionX, 460, 0, 0, 0, 0, Kind.Death);
                                $.other?.push?.(arg4);
                                _root.playSound("summonsound.wav", 150);
                                _root.playSound("Monster_Grunt_0_" + $.getGruntLetter() + ".mp", 100);
                                for ($.j of keys($.other)) {
                                    safe($.other?.[$.j]).isScythe = true;
                                    safe($.other?.[$.j]).actsWhileAppearing = true;
                                    $.other?.[$.j]?.sprite?.gotoAndStop?.(12);
                                    safe($.other?.[$.j]).hp = 15;
                                    safe($.other?.[$.j]).passesThroughEnemies = true;
                                    safe($.other?.[$.j]).altState = true;
                                }
                            }
                            break;
                        case 11:
                            if (!$.current?.hasSentHorse) {
                                _root.playSound("Monster_Yell_A_" + random(3) + ".mp", 100);
                                safe($.current).hasSentHorse = true;
                                $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.Death);
                                _root.playSound("summonsound.wav", 150);
                                $.other?.sprite?.gotoAndStop?.(8);
                                safe($.other).isHorse = true;
                                safe($.other).chargeState = true;
                                safe($.other?.sprite)._xscale = $.current?.sprite?._xscale;
                                safe($.other).actsWhileAppearing = true;
                                safe($.current).passesThroughEnemies = true;
                            }
                            break;
                        case 8:
                            safe($.current).velocityX = $.current?.sprite?._xscale * 0.18;
                            if ($.current?.chargeState) {
                                $.tmp1 = false;
                                if ($.current?.positionX > 750) {
                                    safe($.current).positionX = 10;
                                    $.tmp1 = true;
                                } else if ($.current?.positionX < -150) {
                                    safe($.current).positionX = 630;
                                    $.tmp1 = true;
                                }
                                if ($.tmp1) {
                                    $.tmp1 = 95;
                                    safe($.current).positionY += $.tmp1;
                                    if ($.current?.positionY > 430) {
                                        safe($.current).positionY -= $.tmp1 * 3;
                                    }
                                }
                            }
                    }
                    break;
                case Kind.War:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    if (($.current?.phaseStarted || $.current?.hp / $.healthByKind?.[$.current?.kind] < 0.5) && $.current?.sprite?._currentframe < 9) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                        if (!$.current?.phaseStarted) {
                            safe($.current).splatterPending = true;
                            safe($.current).phaseStarted = true;
                            $.current?.sprite?.gotoAndStop?.(10);
                        } else {
                            $.current?.sprite?.gotoAndStop?.(9);
                        }
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 9:
                            safe($.current).chaseSpeed += 0.1;
                            safe($.current).chaseSpeed *= 0.955;
                            $.tmp1 = 1 + $.current?.chaseSpeed * 0.1;
                            safe($.current).velocityX *= $.tmp1;
                            safe($.current).velocityY *= $.tmp1;
                            $.walkTo($.current, $.chaseTargetX, $.chaseTargetY, $.current?.chaseSpeed * 0.55 + 0.5);
                            safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                            safe($.current).positionY = Math.min(410, Math.max(180, $.current?.positionY));
                            if ($.blocksWalker($.current?.positionX, $.current?.positionY)) {
                                safe($.current).positionX += $.getRandomVectorPart(5);
                                safe($.current).positionY += $.getRandomVectorPart(5);
                            }
                            $.faceSideways($.current?.velocityX);
                            if ($.current?.lastStaggerFrame + 10 > $.roomFrame) {
                                safe($.current).hpCheckpoint = $.current?.hp;
                            }
                            if ($.current?.hp + 85 - $.current?.chaseSpeed * 5 < $.current?.hpCheckpoint) {
                                $.current?.sprite?.gotoAndStop?.(10);
                            }
                            if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                                $.current?.sprite?.body?.gotoAndStop?.(3);
                            } else {
                                $.current?.sprite?.body?.gotoAndStop?.(2);
                            }
                            break;
                        case 10:
                            safe($.current).lastStaggerFrame = $.roomFrame;
                            safe($.current).hpCheckpoint = $.current?.hp;
                            safe($.current).chaseSpeed = 0.5;
                            break;
                        case 1:
                        case 2:
                            $.wander();
                            $.tmp1 = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                            if (random(90) == 0 && $.tmp1 < 200) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            } else if (either($.tmp1 > 150 && random(200) == 0, Math.abs($.vectorY) < 20 && random(30) == 0)) {
                                _root.playSound("Monster_Yell_A_" + random(3) + ".mp", 100);
                                $.faceSideways($.player?.positionX - $.current?.positionX);
                                $.current?.sprite?.gotoAndStop?.(7);
                                safe($.current).aimX = $.current?.positionX;
                                safe($.current).aimY = $.current?.positionY;
                                safe($.current).chargeState = 3;
                                safe($.current)._visible = safe($.current).isTangible = true;
                            } else if (random(180) == 0) {
                                $.current?.sprite?.gotoAndStop?.(6);
                                _root.playSound("Monster_Roar_" + random(4) + ".mp");
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 5) {
                                $.shootCross($.current?.positionX, $.current?.positionY, 10, true);
                            }
                            break;
                        case 6:
                            if ($.current?.sprite?.sprite?._currentframe == 30) {
                                safe($.current).isTangible = false;
                                $.bombRainTimer = 25;
                            } else if (!$.current?.isTangible && $.bombRainTimer < -80) {
                                safe($.current).isTangible = true;
                                $.current?.sprite?.gotoAndStop?.(8);
                                safe($.current).aimX = $.current?.positionX;
                                safe($.current).aimY = $.current?.positionY;
                                if ($.player?.positionX > 320) {
                                    safe($.current).positionX = 10;
                                    $.faceSideways(100);
                                } else {
                                    $.faceSideways(-100);
                                    safe($.current).positionX = 630;
                                }
                                safe($.current)._visible = true;
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 33) {
                                safe($.current)._visible = false;
                            }
                            break;
                        case 8:
                            safe($.current).velocityX = $.current?.sprite?._xscale * 0.18;
                            if ($.current?.chargeState > 0) {
                                $.tmp1 = false;
                                if ($.current?.positionX > 619) {
                                    safe($.current).positionX = 10;
                                    $.tmp1 = true;
                                } else if ($.current?.positionX < 21) {
                                    safe($.current).positionX = 630;
                                    $.tmp1 = true;
                                }
                                if ($.tmp1) {
                                    $.tmp1 = 95;
                                    safe($.current).positionY += $.tmp1;
                                    if ($.current?.positionY > 430) {
                                        safe($.current).positionY -= $.tmp1 * 3;
                                    }
                                    safe($.current).chargeState--;
                                }
                            // BUG OF THE ORIGINAL: `aimY` instead of `aimX`: the place from left to right is compared with the height where
                            // the charge began. Eternal Edition has it right for Famine. Effect: War and the head of the Headless Horseman,
                            // in the older versions Famine too, end a charge at a column that depends on the height of the charge instead
                            // of the place where it began.
                            } else if (($.current?.positionX - (settings.questionableFixes ? $.current?.aimX : $.current?.aimY)) * $.current?.velocityX > 0) {
                                $.current?.sprite?.gotoAndStop?.(1);
                            }
                    }
                    break;
                case Kind.TheFallen:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    if (($.current?.phaseStarted || $.current?.hp / $.healthByKind?.[$.current?.kind] < 0.5) && $.current?._xscale > 90 && $.current?.variant == 1) {
                        if (!$.current?.phaseStarted) {
                            safe($.current).splatterPending = true;
                            safe($.current).phaseStarted = true;
                            _root.playSound("Monster_Roar_2.mp", 100);
                        }
                        $.current?.sprite?.gotoAndStop?.(9);
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            $.runStraight(1);
                            $.faceSideways($.current?.velocityX);
                            $.showWalking(3);
                            if (random(3) == 0 || $.current?._xscale > 90) {
                                if (random(140 - $.current?.variant * 60) == 0 && either($.current?.variant == 1, $.getAlignedDistance($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 400))) {
                                    if ($.current?.variant == 1) {
                                        $.current?.sprite?.gotoAndStop?.(7);
                                    } else {
                                        $.current?.sprite?.gotoAndStop?.(6);
                                    }
                                    _root.playSound("Monster_Yell_B_0.mp3", 100);
                                } else if (random(20) == 0) {
                                    if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 230)) {
                                        $.faceSideways($.player?.positionX - $.current?.positionX);
                                        $.current?.sprite?.gotoAndStop?.(5);
                                    }
                                }
                            }
                            break;
                        case 9:
                            safe($.current).isTangible = false;
                            if ($.current?.sprite?.sprite?._currentframe == 25) {
                                _root.playSound("summonsound.wav", 200);
                                $.vectorX = 30;
                                $.other = $.createThing($.current?.positionX + $.vectorX, $.current?.positionY - 20, 0, 0, 0, 0, Kind.TheFallen);
                                $.third = $.createThing($.current?.positionX - $.vectorX, $.current?.positionY - 20, 0, 0, 0, 0, Kind.TheFallen);
                                safe($.other).hp *= 0.5;
                                safe($.third).hp *= 0.5;
                                safe($.other)._xscale = safe($.third)._yscale = 75;
                                safe($.third)._xscale = safe($.other)._yscale = 75;
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 65) {
                                safe($.current).isFinished = true;
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 20 || $.current?.sprite?.sprite?._currentframe == 34) {
                                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000);
                                if ($.current?.sprite?.sprite?._currentframe == 20) {
                                    $.tmp1 = true;
                                    _root.playSound("Monster_Grunt_2_" + $.getGruntLetter() + ".mp", 100);
                                } else {
                                    $.tmp1 = 2;
                                    _root.playSound("Monster_Grunt_1_" + $.getGruntLetter() + ".mp", 100);
                                }
                                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                $.distance = -8.2 / $.distance;
                                $.vectorX *= $.distance;
                                $.vectorY *= $.distance;
                                $.shootPattern($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY, $.tmp1);
                            }
                            break;
                        case 7:
                            if ($.current?.sprite?.sprite?._currentframe < 7) {
                                break;
                            }
                            safe($.current).hpAtCharge = $.current?.hp;
                        case 8:
                            $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000);
                            $.distance = 1.4 / $.distance;
                            $.vectorX *= $.distance;
                            $.vectorY *= $.distance;
                            safe($.current).velocityX -= $.vectorX;
                            safe($.current).velocityY -= $.vectorY;
                            $.faceSideways($.player?.positionX - $.current?.positionX);
                            if ($.current?.hpAtCharge > $.current?.hp + $.current?.maxHp / 8) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            }
                            break;
                        case 6:
                            if ($.current?.sprite?.sprite?._currentframe > 20 && $.current?.sprite?.sprite?._currentframe < 50) {
                                safe($.current).aimY = 0;
                                safe($.current).aimX = random(2) - 0.5;
                                $.fireLaser($.current);
                                safe($.current).aimX = 0;
                                safe($.current).aimY = random(2) - 0.5;
                                $.fireLaser($.current);
                                safe($.current).aimX = safe($.current).aimY = undefined;
                            }
                    }
                    break;
                case Kind.Satan:
                    if (!$.current?.voiceStage) {
                        safe($.current).voiceStage = true;
                        _root.playSound("satan appear.mp");
                    }
                    if ($.current?.sprite?._currentframe == 3 && $.current?.sprite?.sprite?._currentframe == 17) {
                        _root.playSound("satan blast.mp", 50);
                    }
                    if ($.current?.sprite?._currentframe == 8 && $.current?.sprite?.sprite?._currentframe == 83) {
                        _root.playSound("satan grow.mp", 50);
                    }
                    safe($.current).velocityY *= 0.8;
                    safe($.current).velocityX *= 0.8;
                    $.playNextFrame();
                    safe($.current).variant = 2;
                    if ($.current?.satanPhase == 5) {
                        $.updateSatanFoot();
                    } else {
                        if ($.current?.satanPhase == undefined) {
                            safe($.current).satanPhase = 1;
                            safe($.current).fire = 0;
                            if ($.current?.satanPhase < 3) {
                                safe($.current).isTangible = false;
                                $.current?.sprite?.gotoAndStop?.(1);
                                safe($.current).tileIndex = $.getTileAt($.current?.positionX, $.current?.positionY + 80);
                                safe($.tileValues)[$.current?.tileIndex] = 1;
                            }
                        }
                        $.satanBoss = $.current;
                        switch ($.current?.satanPhase) {
                            case 1:
                                safe($.tileValues)[$.current?.tileIndex] = 2;
                                if (safe($.current).fire++ > 130) {
                                    safe($.current).fire = 0;
                                    safe($.current).satanPhase++;
                                    $.vectorX = 50;
                                    $.vectorY = 110;
                                    $.createThing($.current?.positionX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, Kind.TheFallen);
                                    $.createThing($.current?.positionX + $.vectorX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, 55.3);
                                    $.createThing($.current?.positionX - $.vectorX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, 55.3);
                                    _root.playSound("satan blast.mp");
                                    _root.playSound("summonsound.wav", 200);
                                }
                                if ($.playerWasHit) {
                                    $.playerWasHit = false;
                                    $.current?.sprite?.gotoAndStop?.(2);
                                }
                                break;
                            case 2:
                                if ($.bossBarCount == 1) {
                                    if (safe($.current).fire++ > 25) {
                                        if ($.current?.sprite?._currentframe != 3) {
                                            _root.playSound("satan rise up.mp");
                                            $.current?.sprite?.gotoAndStop?.(3);
                                        }
                                        if ($.current?.sprite?.sprite?._currentframe > 54) {
                                            safe($.current).satanPhase++;
                                        }
                                    }
                                }
                                safe($.tileValues)[$.current?.tileIndex] = 1;
                                break;
                            case 3:
                                $.maxBossCount = 1;
                                safe($.current).isTangible = true;
                                safe($.tileValues)[$.current?.tileIndex] = 0;
                                if ($.current?.sprite?._currentframe < 4) {
                                    $.current?.sprite?.gotoAndStop?.(4);
                                }
                                safe($.current).positionY = Math.max(165, $.current?.positionY);
                                _root.debugText = $.vectorX;
                                switch ($.current?.sprite?._currentframe) {
                                    case 4:
                                        $.vectorY = Math.max(305, $.player?.positionY * 0.93) - $.current?.positionY - 140;
                                        $.vectorX = $.player?.positionX - $.current?.positionX;
                                        $.predictedOffsetX = $.player?.positionX + $.player?.velocityX * 25 - $.current?.positionX;
                                        $.debugMessage = $.vectorX + " " + $.predictedOffsetX;
                                        if (either($.vectorX * $.predictedOffsetX < 0 && $.vectorY > -70 && either($.current?.lastAttack != 6, random(10) == 0), $.current?.lastAttack == 7 && Math.abs($.vectorX) < 40 && random(3) == 0)) {
                                            $.current?.sprite?.gotoAndStop?.(6);
                                            _root.playSound("satan charge up.mp");
                                            safe($.current).lastAttack = 6;
                                        } else if (either(random(15) == 0, random(3) == 0 && ($.current?.lastAttack == 7 || $.current?.lastAttack == 6))) {
                                            $.current?.sprite?.gotoAndStop?.(5);
                                            safe($.current).lastAttack = 5;
                                        } else if (Math.abs($.vectorX) > 100 || $.vectorY < 0) {
                                            safe($.current).velocityX += $.clampMagnitude($.vectorX, 15) * 0.1;
                                            safe($.current).velocityY += $.clampMagnitude($.vectorY, 7) * 0.1;
                                        } else if (Math.abs($.vectorX) > 40 && Math.abs($.predictedOffsetX) < 200 && !($.vectorY < 0)) {
                                            $.current?.sprite?.gotoAndStop?.(7);
                                            _root.playSound("satan charge up.mp", 50);
                                            safe($.current).lastAttack = 7;
                                        }
                                        break;
                                    case 5:
                                        if ($.current?.sprite?.sprite?._currentframe == 56) {
                                            $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000);
                                            if ($.distance > 300 && random(3) != 0) {
                                                $.current?.sprite?.sprite?.gotoAndStop?.(12);
                                            }
                                        }
                                        if ($.current?.sprite?.sprite?._currentframe == 15 || $.current?.sprite?.sprite?._currentframe == 36) {
                                            $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000);
                                            if ($.current?.sprite?.sprite?._currentframe == 15) {
                                                $.tmp1 = true;
                                                _root.playSound("satan spit.mp", 100);
                                            } else {
                                                $.tmp1 = 2;
                                                _root.playSound("satan spit 2.mp", 100);
                                            }
                                            if ($.distance > 300) {
                                                $.distance = -10 / $.distance;
                                            } else {
                                                $.distance = -8.2 / $.distance;
                                            }
                                            $.vectorX *= $.distance;
                                            $.vectorY *= $.distance;
                                            $.shootPattern($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY, $.tmp1);
                                        }
                                        break;
                                    case 6:
                                        if ($.current?.sprite?.sprite?._currentframe > 20 && $.current?.sprite?.sprite?._currentframe < 48) {
                                            safe($.current).aimX = 0;
                                            safe($.current).aimY = 1;
                                            $.aux1 = 20;
                                            $.fireLaser($.current);
                                            safe($.current).positionX -= $.aux1;
                                            $.fireLaser($.current);
                                            safe($.current).positionX += $.aux1 + $.aux1;
                                            $.fireLaser($.current);
                                            safe($.current).positionX -= $.aux1;
                                        }
                                        break;
                                    case 7:
                                        if ($.current?.sprite?.sprite?._currentframe > 18 && $.current?.sprite?.sprite?._currentframe < 46) {
                                            safe($.current).aimX = 0;
                                            safe($.current).aimY = 1;
                                            $.aux1 = 85;
                                            safe($.current).positionX -= $.aux1;
                                            $.fireLaser($.current);
                                            safe($.current).positionX += $.aux1 + $.aux1;
                                            $.fireLaser($.current);
                                            safe($.current).positionX -= $.aux1;
                                        }
                                }
                                break;
                            case 4:
                                if ($.current?.voiceStage != 2) {
                                    safe($.current).voiceStage = 2;
                                    _root.playSound("satan hurt.mp");
                                }
                                $.updateSatanFoot();
                                if ($.current?.linked == undefined && $.current?.sprite?.sprite?._currentframe == 50 && $.current?.sprite?._currentframe == 9) {
                                    $.other = safe($.current).linked = $.createThing($.player?.positionX, $.player?.positionY, 0, 0, 0, 0, Kind.Satan);
                                    safe($.other).satanPhase = 5;
                                    safe($.other)._visible = false;
                                    safe($.other).linked = safe($.other).linked2 = $.current;
                                }
                        }
                    }
                    break;
                case Kind.HorsemanHead:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                            $.wander();
                            $.faceSideways($.current?.velocityX);
                            $.tmp1 = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                            if (random(30) == 0 && $.tmp1 < 200) {
                                $.current?.sprite?.gotoAndStop?.(7);
                            } else if (either(random(120) == 0, Math.abs($.vectorY) < 20 && random(80) == 0)) {
                                _root.playSound("Monster_Yell_A_" + random(3) + ".mp", 100);
                                $.faceSideways($.player?.positionX - $.current?.positionX);
                                $.current?.sprite?.gotoAndStop?.(5);
                                safe($.current).aimX = $.current?.positionX;
                                safe($.current).aimY = $.current?.positionY;
                                safe($.current).chargeState = 3;
                                safe($.current)._visible = safe($.current).isTangible = true;
                            }
                            break;
                        case 7:
                            if ($.current?.sprite?.sprite?._currentframe == 13) {
                                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 5, $.player?.positionY + $.player?.velocityY * 5, 1000);
                                $.tmp1 = true;
                                _root.playSound("Monster_Grunt_2_" + $.getGruntLetter() + ".mp", 100);
                                $.distance = $.getVectorLength($.vectorX, $.vectorY);
                                $.distance = -9.2 / $.distance;
                                $.vectorX *= $.distance;
                                $.vectorY *= $.distance;
                                $.shootPattern($.current?.positionX, $.current?.positionY, $.vectorX, $.vectorY, $.tmp1);
                            }
                            break;
                        case 6:
                            safe($.current).velocityX = $.current?.sprite?._xscale * 0.18;
                            if ($.current?.chargeState > 0) {
                                $.tmp1 = false;
                                if ($.current?.positionX > 619) {
                                    safe($.current).positionX = 10;
                                    $.tmp1 = true;
                                } else if ($.current?.positionX < 21) {
                                    safe($.current).positionX = 630;
                                    $.tmp1 = true;
                                }
                                if ($.tmp1) {
                                    $.tmp1 = 95;
                                    safe($.current).positionY += $.tmp1;
                                    if ($.current?.positionY > 430) {
                                        safe($.current).positionY -= $.tmp1 * 3;
                                    }
                                    safe($.current).chargeState--;
                                }
                            // BUG OF THE ORIGINAL: `aimY` instead of `aimX`: the place from left to right is compared with the height where
                            // the charge began. Eternal Edition has it right for Famine. Effect: War and the head of the Headless Horseman,
                            // in the older versions Famine too, end a charge at a column that depends on the height of the charge instead
                            // of the place where it began.
                            } else if (($.current?.positionX - (settings.questionableFixes ? $.current?.aimX : $.current?.aimY)) * $.current?.velocityX > 0) {
                                $.current?.sprite?.gotoAndStop?.(1);
                            }
                    }
                    break;
                case Kind.HeadlessHorseman:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    switch ($.current?.sprite?._currentframe) {
                        case 1:
                        case 2:
                            $.runStraight(1);
                            $.faceSideways($.current?.velocityX);
                            $.showWalking(3);
                            if (random(40) == 0) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 9) {
                                $.fireExplodingShot();
                                _root.playSound("heartout.wav", 100);
                            }
                    }
                    break;
                case Kind.Pestilence:
                    safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                    if ($.roomFrame % 3 == 0) {
                        const arg5 = Math.random() * 0.5 + 0.4;
                        const arg6 = $.current?.splatColor + 1 + random(10);
                        const arg7 = $.current?.positionY + $.getRandomVectorPart(random(20));
                        $.drawStain($.current?.positionX + $.getRandomVectorPart(), arg7, arg6, arg5);
                    }
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    if (($.current?.phaseStarted || $.current?.hp / $.healthByKind?.[$.current?.kind] < 0.5) && $.current?.sprite?._currentframe < 7) {
                        if (!$.current?.phaseStarted) {
                            safe($.current).splatterPending = true;
                            safe($.current).phaseStarted = true;
                        }
                        $.current?.sprite?.gotoAndStop?.(7);
                    }
                    if ($.roomFrame % 7 == 0) {
                        $.other = $.createEffect("bloo", $.current?.positionX, $.current?.positionY);
                        safe($.other)._xscale *= 2;
                        safe($.other)._yscale = $.other?._xscale;
                        $.setTint($.other, 0, 2, 0, 0, 40, 0);
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 7:
                            safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                            $.wander();
                            if (random(40) == 0 && $.lastEnemyCount < 4) {
                                $.current?.sprite?.gotoAndStop?.(9);
                            } else if (random(20) == 0) {
                                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 230)) {
                                    $.faceSideways($.player?.positionX - $.current?.positionX);
                                    $.current?.sprite?.gotoAndStop?.(8);
                                }
                            }
                            break;
                        case 1:
                        case 2:
                            $.runStraight(1);
                            $.faceSideways($.current?.velocityX);
                            $.showWalking(3);
                            if (random(40) == 0 && $.lastEnemyCount < 4) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else if (random(20) == 0) {
                                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 230)) {
                                    $.faceSideways($.player?.positionX - $.current?.positionX);
                                    $.current?.sprite?.gotoAndStop?.(5);
                                }
                            }
                            break;
                        case 6:
                            if ($.current?.sprite?.sprite?._currentframe == 25) {
                                _root.playSound("Monster_Grunt_5.mp", 100);
                                $.vectorX = $.getRandomVectorPart(10);
                                $.vectorY = $.getRandomVectorPart();
                                $.createThing($.current?.positionX + $.vectorX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, 23 + random(2) * 8);
                                $.createThing($.current?.positionX - $.vectorX, $.current?.positionY - $.vectorY, 0, 0, 0, 0, 23 + random(2) * 8);
                                _root.playSound("summonsound.wav", 120);
                            }
                            break;
                        case 9:
                            if ($.current?.sprite?.sprite?._currentframe == 25) {
                                _root.playSound("Wheezy_Cough_" + random(3) + ".mp", 100);
                                $.vectorX = $.getRandomVectorPart(10);
                                $.vectorY = $.getRandomVectorPart();
                                $.other = $.createThing($.current?.positionX + $.current?.sprite?._xscale * 0.4 + $.vectorX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, Kind.AttackFly);
                                $.third = $.createThing($.current?.positionX + $.current?.sprite?._xscale * 0.4 - $.vectorX, $.current?.positionY - $.vectorY, 0, 0, 0, 0, Kind.AttackFly);
                                safe($.other).diesOnContact = safe($.third).diesOnContact = true;
                                safe($.other).frame = safe($.third).frame = -20;
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 22) {
                                $.fireExplodingShot();
                            }
                            break;
                        case 8:
                            if ($.current?.sprite?.sprite?._currentframe == 9) {
                                $.fireExplodingShot();
                            }
                    }
                    break;
                case Kind.Famine:
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    $.playNextFrame();
                    if (($.current?.phaseStarted || $.current?.hp / $.healthByKind?.[$.current?.kind] < 0.3) && $.current?.sprite?._currentframe < 8) {
                        if (!$.current?.phaseStarted) {
                            safe($.current).splatterPending = true;
                            safe($.current).phaseStarted = true;
                        }
                        $.current?.sprite?.gotoAndStop?.(8);
                    }
                    switch ($.current?.sprite?._currentframe) {
                        case 8:
                        case 9:
                            $.updateAimedAttack(300, 8);
                            $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() * 0.6 + 0.6);
                            if (!($.current?.fire > 0)) {
                                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                                $.distance = 0.5 / $.distance;
                                safe($.current).velocityX -= $.vectorX * $.distance;
                                safe($.current).velocityY -= $.vectorY * $.distance;
                            }
                            break;
                        case 1:
                        case 2:
                            $.wander();
                            if (random(40) == 0 && $.lastEnemyCount < 3) {
                                $.current?.sprite?.gotoAndStop?.(5);
                            } else if (Math.abs($.current?.positionY - $.player?.positionY) < 20 && random(5) == 0) {
                                _root.playSound("Monster_Yell_A_" + random(3) + ".mp", 100);
                                $.faceSideways($.player?.positionX - $.current?.positionX);
                                $.current?.sprite?.gotoAndStop?.(6);
                                safe($.current).aimX = $.current?.positionX;
                                safe($.current).aimY = $.current?.positionY;
                                safe($.current).chargeState = true;
                            }
                            break;
                        case 5:
                            if ($.current?.sprite?.sprite?._currentframe == 25) {
                                _root.playSound("Monster_Grunt_5.mp", 100);
                                $.vectorX = $.getRandomVectorPart(50);
                                $.vectorY = $.getRandomVectorPart();
                                $.createThing($.current?.positionX + $.vectorX, $.current?.positionY + $.vectorY, 0, 0, 0, 0, Kind.Pooter);
                                _root.playSound("summonsound.wav", 80);
                            }
                            break;
                        case 7:
                            safe($.current).velocityX = $.current?.sprite?._xscale * 0.18;
                            if ($.current?.chargeState) {
                                if ($.current?.positionX > 619) {
                                    safe($.current).positionX = 0;
                                    safe($.current).chargeState = false;
                                } else if ($.current?.positionX < 21) {
                                    safe($.current).positionX = 640;
                                    safe($.current).chargeState = false;
                                }
                            // BUG OF THE ORIGINAL: `aimY` instead of `aimX`: the place from left to right is compared with the height where
                            // the charge began. Eternal Edition has it right for Famine. Effect: War and the head of the Headless Horseman,
                            // in the older versions Famine too, end a charge at a column that depends on the height of the charge instead
                            // of the place where it began.
                            } else if (($.current?.positionX - (settings.questionableFixes ? $.current?.aimX : $.current?.aimY)) * $.current?.velocityX > 0) {
                                $.current?.sprite?.gotoAndStop?.(1);
                            }
                    }
                    break;
                case Kind.Scolex:
                    $.wormSegmentCount++;
                    safe($.current).wormSegment = $.wormSegmentCount;
                    safe($.scolexSegments)[$.wormSegmentCount] = $.current;
                    if ($.current?.wormSegment == 1) {
                        if ($.current?.sprite?._currentframe == 8 || $.current?.sprite?._currentframe == 9) {
                            safe($.current).savedX = 0;
                            $.playNextFrame();
                            safe($.current).isTangible = true;
                            safe($.current)._visible = true;
                            safe($.current).velocityX = safe($.current).velocityY = 0;
                            safe($.current?.sprite)._y = 0;
                            // @ts-expect-error Right: playNextFrame has moved the playhead, the compiler does not know that.
                            if ($.current?.sprite?._currentframe == 1) {
                                safe($.current).chargeState = 3;
                                safe($.current)._visible = false;
                            }
                            if ($.current?.sprite?.sprite?._currentframe == 46 && $.current?.sprite?._currentframe == 8) {
                                _root.playSound("Boss_Lite_HIss.mp", 100);
                                $.fireShotBurst(15, true);
                            } else if ($.current?.sprite?._currentframe == 9) {
                                if ($.current?.sprite?.sprite?._currentframe == 23) {
                                    _root.playSound("Monster_Roar_2.mp", 100);
                                }
                                if ($.current?.sprite?.sprite?._currentframe == 23 || $.current?.sprite?.sprite?._currentframe == 24 || $.current?.sprite?.sprite?._currentframe == 25) {
                                    $.fireExplodingShot();
                                }
                            }
                        } else {
                            if (!$.current?.phaseStarted) {
                                safe($.current).trailX = [$.current?.positionX];
                                safe($.current).trailY = [$.current?.positionY];
                                safe($.current).trailPoses = [35];
                                safe($.current).aimX = 320 - $.current?.positionX;
                                safe($.current).aimY = 280 - $.current?.positionY;
                                safe($.current).chargeState = true;
                                safe($.current).phaseStarted = true;
                            }
                            if ($.current?.velocityY < -0.5) {
                                $.current?.sprite?.gotoAndStop?.(2);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(1);
                            }
                            if (!$.getDistanceWithin($.current?.positionX, $.current?.positionY, $.current?.trailX?.[0], $.current?.trailY?.[0], 3) || $.current?.sprite?._y > 10) {
                                $.current?.trailX?.unshift?.($.current?.positionX);
                                $.current?.trailY?.unshift?.($.current?.positionY);
                                $.current?.trailPoses?.unshift?.($.current?.sprite?._y);
                            }
                            if ($.current?.trailX?.length > 80) {
                                $.tmp2 = [];
                                $.tmp3 = [];
                                $.tmp4 = [];
                                for ($.k = 0; $.k < 50; $.k++) {
                                    safe($.tmp2)[$.k] = $.current?.trailX?.[$.k];
                                    safe($.tmp3)[$.k] = $.current?.trailY?.[$.k];
                                    safe($.tmp4)[$.k] = $.current?.trailPoses?.[$.k];
                                }
                                safe($.current).trailX = new Array(50);
                                safe($.current).trailY = new Array(50);
                                safe($.current).trailPoses = new Array(50);
                                for ($.k = 0; $.k < 50; $.k++) {
                                    safe($.current?.trailX)[$.k] = $.tmp2?.[$.k];
                                    safe($.current?.trailY)[$.k] = $.tmp3?.[$.k];
                                    safe($.current?.trailPoses)[$.k] = $.tmp4?.[$.k];
                                }
                            }
                            if ($.current?.chargeState && $.current?.chargeState != 2) {
                                if (random(2) == 0 && $.roomFrame > 100 && $.current?.chargeState != 3) {
                                    safe($.current).chargeState = false;
                                    if (random(2) == 0) {
                                        $.current?.sprite?.gotoAndStop?.(8);
                                    } else {
                                        $.current?.sprite?.gotoAndStop?.(9);
                                    }
                                } else {
                                    $.distance = $.getVectorLength($.current?.aimX, $.current?.aimY);
                                    safe($.current).leapVelocity = -2 - $.distance * 0.02;
                                    $.distance = 8 / $.distance;
                                    safe($.current).aimX *= $.distance;
                                    safe($.current).aimY *= $.distance;
                                    safe($.current).savedX = $.current?.positionX;
                                    safe($.current).savedY = $.current?.positionY;
                                    safe($.current).burrowFrame = $.roomFrame;
                                    safe($.current?.sprite)._y = 10;
                                    safe($.current).chargeState = false;
                                    safe($.current).isLeaping = true;
                                    safe($.current).velocityX = $.current?.aimX;
                                    safe($.current).velocityY = $.current?.aimY;
                                    _root.playSound("Maggot_Burst_Out_" + random(2) + ".wav", 100);
                                }
                            }
                            safe($.current?.sprite)._y += $.current?.leapVelocity;
                            safe($.current).leapVelocity += 0.4;
                            if ($.current?.sprite?._y < 33) {
                                safe($.current).isTangible = true;
                                if ($.current?.sprite?._y > 10 && $.current?.isLeaping && $.current?.leapVelocity > 0) {
                                    safe($.current).isLeaping = false;
                                    safe($.current).savedX = $.current?.positionX;
                                    safe($.current).savedY = $.current?.positionY;
                                    safe($.current).burrowFrame = $.roomFrame + 5;
                                    _root.playSound("Maggot_Enter_Ground_" + random(2) + ".wav", 100);
                                }
                                safe($.current).chargeState = 2;
                                safe($.current)._visible = $.current?.sprite?._y < 23;
                            } else {
                                safe($.current)._visible = false;
                                safe($.current).isTangible = false;
                                safe($.current?.sprite)._y = 33;
                                $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 10000);
                                $.tmp1 = $.distance;
                                safe($.current).velocityX *= 0.95;
                                safe($.current).velocityY *= 0.95;
                                $.distance = (250 - $.distance) / $.distance * 0.003;
                                safe($.current).velocityX += $.vectorX * $.distance;
                                safe($.current).velocityY += $.vectorY * $.distance;
                                $.getDistanceWithin($.current?.positionX, $.current?.positionY, 320, 280, 10000);
                                $.distance = Math.min(200, $.distance) / $.distance * 0.002;
                                safe($.current).velocityX -= $.vectorX * $.distance;
                                safe($.current).velocityY -= $.vectorY * $.distance;
                                if ($.current?.leapVelocity - $.tmp1 / 20 > 15 && $.current?.chargeState == 2 && $.tmp1 > 100) {
                                    safe($.current).aimX = $.player?.positionX;
                                    safe($.current).aimY = $.player?.positionY;
                                    safe($.current).aimX -= $.current?.positionX;
                                    safe($.current).aimY -= $.current?.positionY;
                                    safe($.current).chargeState = true;
                                }
                            }
                        }
                    } else if ($.current?.wormSegment == 7) {
                        safe($.current).isTangible = false;
                        if ($.scolexSegments?.[1]?.savedX > 0) {
                            safe($.current).velocityX = safe($.current).velocityY = 0;
                            $.other = $.scolexSegments?.[1];
                            if ($.other?.burrowFrame + 15 > $.roomFrame) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(10);
                            }
                            safe($.current).positionX = $.other?.savedX;
                            safe($.current).positionY = $.other?.savedY;
                            safe($.current)._visible = true;
                        } else {
                            safe($.current)._visible = false;
                        }
                    } else {
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                        $.tmp1 = [0, 0, 4, 2, 4, 4, 5];
                        $.current?.sprite?.gotoAndStop?.($.tmp1?.[$.current?.wormSegment]);
                        $.tmp1 = [0, 0, 100, 100, 92, 85, 100];
                        safe($.current?.sprite?.sprite)._xscale = safe($.current?.sprite?.sprite)._yscale = $.tmp1?.[$.current?.wormSegment];
                        $.tmp1 = [0, 0, 3, 7, 11, 15, 18];
                        $.other = $.scolexSegments?.[1];
                        $.tmp2 = Math.min($.other?.trailX?.length - 1, $.tmp1?.[$.current?.wormSegment]);
                        if ($.tmp2 > 0) {
                            safe($.current).positionX = $.other?.trailX?.[$.tmp2];
                            safe($.current).positionY = $.other?.trailY?.[$.tmp2];
                            safe($.current?.sprite)._y = $.other?.trailPoses?.[$.tmp2];
                            if ($.current?.sprite?._y < 33) {
                                safe($.current).isTangible = true;
                                safe($.current)._visible = $.current?.sprite?._y < 26;
                            } else {
                                safe($.current)._visible = false;
                                safe($.current).isTangible = false;
                                safe($.current?.sprite)._y = 33;
                            }
                        } else {
                            safe($.current)._visible = false;
                            safe($.current).isTangible = false;
                        }
                    }
                    safe($.current?.sprite?.shadow)._y = -$.current?.sprite?._y;
            }
        };
        /**
         * One frame of behaviour of the handled enemy. Runs the three other big behaviour functions first, then its own switch over the
         * kinds 10, 11, 12, 15, 16, 17, 19, 22, 24, 26, 26.5, 27, 35, 38, 42, 56, 58, 59, 60, 87, 89 and 90; several cases fall through
         * on purpose (90 into 26 into 12, 35 into 10). Returns nothing.
         */
        $.runEnemyAi = function runEnemyAi(): void {
            let otherScope: any = $;
            $.updateEnemyGroups();
            $.updateMomAndSins();
            $.updateBosses();
            switch ($.current?.kind) {
                case Kind.LarryJr:
                    if ($.current?.championType == 7) {
                        safe($.current).velocityX *= 0.96;
                        safe($.current).velocityY *= 0.96;
                    }
                    safe($.current).passesThroughEnemies = true;
                    safe($.current).ignoresWalls = true;
                    $.markTile();
                    if ($.tileValues?.[$.current?.tileIndex] > 1.8) {
                        $.hurtThing($.current, 3);
                    }
                    if (!$.current?.didSearchChain) {
                        $.current?.sprite?.gotoAndStop?.(7);
                        safe($.current).aloneTimer = 0;
                        safe($.current).didSearchChain = true;
                        for ($.k of keys($.things)) {
                            otherScope.other = $.things?.[$.k];
                            if (otherScope.other?.kind == Kind.LarryJr) {
                                if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY, $.tileSize + 2) && !eq(otherScope.other?.linked, $.current) && !eq(otherScope.other, $.current)) {
                                    safe($.current).linked = otherScope.other;
                                    safe(otherScope.other).hasFollower = true;
                                }
                            }
                        }
                        safe($.current).trailX = [];
                        safe($.current).trailY = [];
                        safe($.current).trailPoses = [];
                        $.tmp1 = 1;
                    } else if ($.roomFrame - $.current?.frame < 25) {
                        if ($.current?.linked?.kind == Kind.LarryJr) {
                            $.current?.sprite?.gotoAndStop?.(4);
                        } else {
                            $.current?.sprite?.gotoAndStop?.(9);
                        }
                    } else {
                        if ($.current?.linked?.kind == Kind.LarryJr) {
                            otherScope.other = $.current?.linked;
                            safe(otherScope.other).linked2 = $.current;
                            if ($.current?.championType == 7) {
                                if (Math.abs(otherScope.other?.hp - $.current?.hp) > 1) {
                                    $.tmp1 = (otherScope.other?.hp - $.current?.hp) / 2;
                                    safe(otherScope.other).hp -= $.tmp1;
                                    safe($.current).hp += $.tmp1;
                                }
                            }
                            $.current?.sprite?.gotoAndStop?.(7);
                            if (otherScope.other?.isEnding) {
                                safe($.current).linked = undefined;
                            } else if (otherScope.other?.trailX?.length > 0) {
                                if ($.current?.championType == 7) {
                                    $.tmp0 = Math.min(6, otherScope.other?.trailX?.length - 1);
                                } else {
                                    $.tmp0 = Math.min(4, otherScope.other?.trailX?.length - 1);
                                }
                                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.trailX?.[$.tmp0], otherScope.other?.trailY?.[$.tmp0], 1000);
                                $.tmp2 = 10;
                                if ($.distance < $.tmp2) {
                                    safe($.current).positionX = otherScope.other?.trailX?.[$.tmp0];
                                    safe($.current).positionY = otherScope.other?.trailY?.[$.tmp0];
                                    $.tmp1 = otherScope.other?.trailPoses?.[$.tmp0];
                                } else {
                                    $.distance = $.tmp2 / $.distance;
                                    $.vectorX *= $.distance;
                                    $.vectorY *= $.distance;
                                    safe($.current).positionX -= $.vectorX;
                                    safe($.current).positionY -= $.vectorY;
                                    $.pickDirectionFrame();
                                    otherScope.other?.trailX?.push?.(otherScope.other?.trailX?.[$.tmp0] + $.vectorX);
                                    otherScope.other?.trailY?.push?.(otherScope.other?.trailY?.[$.tmp0] + $.vectorY);
                                    otherScope.other?.trailPoses?.push?.($.tmp1);
                                }
                                safe(otherScope.other).hasFollower = true;
                            }
                        } else if (!$.current?.hasFollower) {
                            if (safe($.current).aloneTimer++ > 10) {
                                safe($.current).isEnding = true;
                            }
                        } else if (!$.current?.gotHeadBonus) {
                            safe($.current).gotHeadBonus = true;
                            if ($.current?.championType != 7) {
                                safe($.current).hp += 25;
                            }
                        } else if (!($.current?.fire > 30)) {
                            $.current?.sprite?.gotoAndStop?.(1);
                            $.runStraight(2);
                            $.damageTile($.current?.tileAhead);
                            $.vectorX = $.current?.velocityX;
                            $.vectorY = $.current?.velocityY;
                            $.pickDirectionFrame();
                            if ($.current?.championType == 3 && random(3) == 0) {
                                $.shootWhileWalking();
                            }
                        } else {
                            safe($.current).fire--;
                        }
                        if (!$.getDistanceWithin($.current?.positionX, $.current?.positionY, $.current?.trailX?.[0], $.current?.trailY?.[0], 3)) {
                            $.current?.trailX?.unshift?.($.current?.positionX);
                            $.current?.trailY?.unshift?.($.current?.positionY);
                            $.current?.trailPoses?.unshift?.($.tmp1);
                        }
                    }
                    $.current?.sprite?.sprite?.sprite?.gotoAndStop?.($.tmp1);
                    if ($.current?.trailX?.length > 10) {
                        $.tmp2 = [];
                        $.tmp3 = [];
                        $.tmp4 = [];
                        for ($.k = 0; $.k < 7; $.k++) {
                            safe($.tmp2)[$.k] = $.current?.trailX?.[$.k];
                            safe($.tmp3)[$.k] = $.current?.trailY?.[$.k];
                            safe($.tmp4)[$.k] = $.current?.trailPoses?.[$.k];
                        }
                        safe($.current).trailX = new Array(7);
                        safe($.current).trailY = new Array(7);
                        safe($.current).trailPoses = new Array(7);
                        for ($.k = 0; $.k < 7; $.k++) {
                            safe($.current?.trailX)[$.k] = $.tmp2?.[$.k];
                            safe($.current?.trailY)[$.k] = $.tmp3?.[$.k];
                            safe($.current?.trailPoses)[$.k] = $.tmp4?.[$.k];
                        }
                    }
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    if (random(16) == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() * 0.6 + 0.6);
                    }
                    if ($.current?.hasFollower > 0) {
                    } else if (!eq(_root.currentRoom, _root.challengeRoom) && $.roomFrame > 20 && either(random(100) == 0, random(20) == 0 && $.current?.hasFollower < 0)) {
                        $.tmp1 = 5;
                        $.tmp2 = $.getTileAt($.current?.trailX?.[$.tmp1], $.current?.trailY?.[$.tmp1]);
                        if ($.current?.championType != 7) {
                            $.placeBlock("breakblock", $.tmp2, true);
                        }
                    }
                    safe($.current).hasFollower = false;
                    break;
                case Kind.Hive:
                    safe($.current).ignoresEnemies = $.roomFrame % 2 == 0;
                    if ($.current?.sprite?._currentframe < 3) {
                        $.fleeAndHide();
                        $.faceSideways($.current?.velocityX);
                        $.showWalking(2);
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                    } else {
                        $.playNextFrame();
                    }
                    if ($.current?.fleeTimer > 0 && !(safe($.current).fire-- > 0) && $.lastEnemyCount < random(5) + 4) {
                        if ($.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 300)) {
                            if ($.isWallFreeLine($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY)) {
                                safe($.current).fire = 75;
                                $.current?.sprite?.gotoAndStop?.(5);
                                $.faceSideways(-$.vectorX);
                                $.tmp1 = $.current?.positionX;
                                $.tmp2 = $.current?.positionY;
                                $.distance = -7 / $.distance;
                                $.vectorX *= $.distance;
                                $.vectorY *= $.distance;
                                otherScope = {other: $.createThing($.tmp1, $.tmp2, 0, $.vectorX, $.vectorY, 0, Kind.AttackFly)};
                                _root.playSound("Wheezy_Cough_" + random(3) + ".mp", 100);
                                safe(otherScope.other).frame -= 20;
                                safe(otherScope.other).diesOnContact = true;
                                safe(otherScope.other).ignoresEnemies = true;
                            } else {
                                safe($.current).fire = 7;
                            }
                        } else {
                            safe($.current).fire = 3;
                        }
                    }
                    break;
                case Kind.Mulligan:
                    safe($.current).ignoresEnemies = $.roomFrame % 2 == 0;
                    if ($.current?.sprite?._currentframe < 3) {
                        $.fleeAndHide();
                        $.faceSideways($.current?.velocityX);
                        $.showWalking(2);
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                        if ($.current?.fleeTimer > 0) {
                            $.current?.sprite?.variantSprite?.gotoAndStop?.(2);
                            $.current?.sprite?.sprite?.variantSprite?.gotoAndStop?.(2);
                        } else {
                            $.current?.sprite?.variantSprite?.gotoAndStop?.(1);
                            $.current?.sprite?.sprite?.variantSprite?.gotoAndStop?.(1);
                        }
                        if ($.current?.hasBumped && random(300) == 0) {
                            $.current?.sprite?.gotoAndStop?.(5);
                        }
                    } else {
                        safe($.current).velocityX *= 0.8;
                        safe($.current).velocityY *= 0.8;
                        $.playNextFrame();
                        if ($.current?.sprite?.sprite?._currentframe > 20) {
                            safe($.current).isEnding = true;
                            $.shootCross($.current?.positionX, $.current?.positionY, 7);
                        }
                    }
                    break;
                case Kind.Unnamed17:
                    $.wander();
                    if (($.roomFrame + $.current?.index) % 3 == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY, 1 + random(10), Math.random() * 0.9 + 0.5);
                    }
                    safe($.current).velocityX *= 0.6;
                    safe($.current).velocityY *= 0.6;
                    break;
                case Kind.Clotty:
                    safe($.current).ignoresEnemies = $.roomFrame % 2 == 0;
                    $.playNextFrame();
                    if ($.current?.variant == 2) {
                        $.blackBloodMode = 2;
                    }
                    if (($.roomFrame + $.current?.index) % 5 == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY, 1 + random(10), Math.random() * 0.7 + 0.5);
                    }
                    safe($.current).velocityX *= 0.9;
                    safe($.current).velocityY *= 0.9;
                    switch ($.current?.currentAction) {
                        default:
                            safe($.current).actionDone = false;
                            safe($.current).currentAction = random(2) + 1;
                            safe($.current).modeStartFrame = $.roomFrame;
                            break;
                        case 1:
                            if (either($.current?.sprite?._currentframe == 1 && $.current?.actionDone, random(30) == 0 && $.roomFrame - $.current?.modeStartFrame > 30)) {
                                safe($.current).currentAction = 2;
                                safe($.current).actionDone = false;
                            } else {
                                $.current?.sprite?.gotoAndStop?.(5);
                                if ($.current?.sprite?.sprite?._currentframe > 8 && !$.current?.actionDone) {
                                    if ($.current?.variant == 2) {
                                        $.shootCross($.current?.positionX, $.current?.positionY, 7, 2);
                                    } else {
                                        $.shootCross($.current?.positionX, $.current?.positionY, 7);
                                    }
                                    safe($.current).actionDone = true;
                                }
                            }
                            break;
                        case 2:
                            $.wander();
                    }
                    break;
                case Kind.Baby:
                    $.markTile($.current);
                    safe($.current).velocityX *= 0.7;
                    safe($.current).velocityY *= 0.7;
                    if (!($.current?.sprite?._currentframe > 5)) {
                        if (random(10) == 0) {
                            $.drawStain($.current?.positionX, $.current?.positionY, random(10), Math.random() * 0.3 + 0.2);
                        }
                        $.playNextFrame();
                        $.updateAimedAttack(200, 5);
                        if ($.getAlignedDistance($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 400) || $.current?.teleportCharge > 20) {
                            safe($.current).teleportCharge++;
                        }
                        safe($.current).teleportCharge += Math.random() * 0.1;
                        if ($.current?.teleportCharge > 20) {
                            if ($.current?.aimX == undefined) {
                                $.chooseTeleportTarget();
                            }
                            if ($.current?.sprite?._currentframe == 1 && $.current?.teleportCharge > 40 && $.current?.aimX != undefined) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            }
                        }
                        safe($.current).isTangible = true;
                    } else {
                        safe($.current).isTangible = false;
                        $.playNextFrame();
                        if ($.current?.sprite?._currentframe == 1 && $.current?.aimX != undefined) {
                            $.current?.sprite?.gotoAndStop?.(7);
                            safe($.current).positionX = $.current?.aimX;
                            safe($.current).positionY = $.current?.aimY;
                            safe($.current).aimX = undefined;
                            safe($.current).teleportCharge = 0;
                        }
                    }
                    if (!($.current?.fire > 0)) {
                        $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                        $.distance = 0.33 / $.distance;
                        safe($.current).velocityX -= $.vectorX * $.distance;
                        safe($.current).velocityY -= $.vectorY * $.distance;
                    }
                    break;
                case Kind.Fred:
                    $.markTile($.current);
                    safe($.current).velocityX *= 0.65;
                    safe($.current).velocityY *= 0.65;
                    $.tmp1 = false;
                    $.tmp2 = $.playNextFrame();
                    if ($.tmp2 == 2 || $.tmp2 == 5) {
                        $.current?.sprite?.gotoAndStop?.(6);
                    }
                    if (($.current?.sprite?._currentframe == 2 || $.current?.sprite?._currentframe == 5) && $.current?.sprite?.sprite?._currentframe == 29 || $.current?.sprite?._currentframe == 6 && $.current?.sprite?.sprite?._currentframe == 5) {
                        _root.playSound("Meat_jumps" + random(5) + ".wav");
                    }
                    if ($.current?.sprite?._currentframe == 1) {
                        $.tmp1 = true;
                        if (random(30) == 0) {
                            if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 200)) {
                                $.current?.sprite?.gotoAndStop?.(8);
                            }
                        }
                        if (random(20) == 0) {
                            $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                            $.distance = 100 / $.distance;
                            $.findFreeSpot($.current?.positionX - $.vectorX * $.distance, $.current?.positionY - $.vectorY * $.distance, 0);
                            safe($.current).aimX = $.vectorX;
                            safe($.current).aimY = $.vectorY;
                            if ($.current?.positionY > $.current?.aimY) {
                                $.current?.sprite?.gotoAndStop?.(2);
                            } else {
                                $.current?.sprite?.gotoAndStop?.(5);
                            }
                            safe($.current).tmp1 = 0;
                            $.tmp1 = false;
                        }
                    } else if ($.current?.sprite?._currentframe == 2 || $.current?.sprite?._currentframe == 5) {
                        if ($.current?.sprite?.sprite?._currentframe > 4) {
                            safe($.current).isTangible = $.current?.sprite?.sprite?._currentframe < 27;
                            if ($.current?.sprite?.sprite?._currentframe > 27) {
                                if ($.current?.sprite?.sprite?._currentframe == 29) {
                                    $.shootCross($.current?.positionX, $.current?.positionY + 10, 7, 2);
                                    _root.playSound("meatheadshoot" + $.roomFrame % 3 + ".wav");
                                }
                                $.chooseTeleportTarget(true);
                            } else {
                                safe($.current).tmp1 = Math.min(1, $.current?.tmp1 * 1.07 + 0.005);
                                safe($.current).positionX = $.current?.aimX * $.current?.tmp1 + $.current?.positionX * (1 - $.current?.tmp1);
                                safe($.current).positionY = $.current?.aimY * $.current?.tmp1 + $.current?.positionY * (1 - $.current?.tmp1);
                            }
                        }
                        $.tmp1 = false;
                    } else if ($.current?.sprite?._currentframe == 6) {
                        $.tmp1 = true;
                    } else if ($.current?.sprite?._currentframe == 8) {
                        if ($.current?.sprite?.sprite?._currentframe == 9) {
                            _root.playSound("heartout.wav", 70);
                            $.fireExplodingShot();
                        }
                        $.tmp1 = true;
                    }
                    if ($.tmp1) {
                        safe($.current).isTangible = $.current?.sprite?._currentframe != 2 && $.current?.sprite?._currentframe != 5 || $.current?.sprite?.sprite?._currentframe < 30;
                        safe($.current).positionX = $.current?.aimX;
                        safe($.current).positionY = $.current?.aimY;
                    }
                    break;
                case Kind.Eye:
                    if ($.current?.sprite?._currentframe != 5) {
                        $.current?.sprite?.gotoAndStop?.(1);
                    }
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                    safe($.current).positionX = $.current?.aimX;
                    safe($.current).positionY = $.current?.aimY;
                    if ($.current?.sprite?._currentframe == 1) {
                        $.tmp1 = $.getHalfAngle($.current?.positionX - $.player?.positionX - $.player?.velocityX * 1, $.current?.positionY - $.player?.positionY - $.player?.velocityX * 1) - 90;
                        $.tmp1 -= $.current?.angle;
                        $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                        $.tmp2 = 3 + $.current?.variant * 3 - $.distance / 330;
                        $.tmp1 = $.clampMagnitude($.normalizeAngle($.tmp1), $.tmp2);
                        if (Math.abs($.tmp1) < $.tmp2 / 2 && random(10) == 0) {
                            $.current?.sprite?.gotoAndStop?.(5);
                        }
                        safe($.current).angle += $.tmp1;
                    } else if ($.current?.sprite?._currentframe == 5) {
                        if ($.playNextFrame($.current?.sprite?.sprite?.sprite)) {
                            $.current?.sprite?.gotoAndStop?.(1);
                        }
                        if ($.current?.sprite?.sprite?.sprite?.firesNow) {
                            safe($.current?.sprite?.sprite?.sprite).firesNow = false;
                            $.fireLaserAtAngle($.current?.angle * $.degreesToRadians);
                        }
                        safe($.current?.sprite?.sprite?.sprite)._rotation = $.current?.angle;
                    }
                    safe($.current?.sprite?.variantSprite)._rotation = $.current?.angle;
                    break;
                case Kind.Maw:
                    if ($.current?.kind == Kind.Maw) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                        safe($.current).positionY = Math.min(410, Math.max(170, $.current?.positionY));
                    }
                    safe($.current).passesThroughEnemies = false;
                    if (random(10) == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY, random(10), Math.random() * 0.5 + 0.4);
                    }
                    if (!($.current?.fire > 0)) {
                        $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 1000);
                        $.distance = 0.13 / $.distance;
                        if ($.current?.variant == 2) {
                            $.distance *= 3;
                        }
                        safe($.current).velocityX -= $.vectorX * $.distance;
                        safe($.current).velocityY -= $.vectorY * $.distance;
                    }
                    safe($.current).velocityX *= 0.93;
                    safe($.current).velocityY *= 0.93;
                case Kind.Lump:
                case Kind.Horf:
                case Kind.Host:
                case Kind.StoneGrimace:
                    if ($.current?.kind == Kind.Host) {
                        if ($.current?.sprite?._currentframe == 5 && ($.current?.sprite?.sprite?._currentframe == 9 || $.current?.sprite?.sprite?._currentframe == 55)) {
                            _root.playSound("animal_squish" + random(3) + ".wav", 100);
                        }
                    }
                    $.tmp1 = 4;
                    if ($.current?.kind == Kind.StoneGrimace) {
                        safe($.current).positionX = $.current?.aimX;
                        safe($.current).positionY = $.current?.aimY;
                        $.tmp1 = 12;
                        safe($.tileValues)[$.current?.tileIndex] = 3;
                    }
                    if ($.framesSinceClear > 30 && $.current?.kind == Kind.StoneGrimace) {
                        $.current?.sprite?.gotoAndStop?.(3);
                    } else {
                        if ($.current?.kind != Kind.Maw) {
                            safe($.current).velocityX *= 0.7;
                            safe($.current).velocityY *= 0.7;
                        }
                        if ($.current?.kind != Kind.Lump || $.current?.sprite?.sprite?._currentframe != 22 || $.current?.fire > 0) {
                            $.playNextFrame();
                        } else if (random(50) == 0) {
                            $.current?.sprite?.gotoAndStop?.(5);
                            $.current?.sprite?.sprite?.gotoAndStop?.(49);
                        }
                        if ($.current?.variant != 2 || $.current?.kind == Kind.Host) {
                            $.updateAimedAttack(200, $.tmp1);
                        }
                    }
                    if ($.current?.kind == Kind.Lump) {
                        $.markTile($.current);
                        if ($.current?.hasAppeared) {
                            if ($.current?.sprite?._currentframe < 3) {
                                $.current?.sprite?.gotoAndStop?.(2);
                                safe($.current).isTangible = false;
                                $.chooseTeleportTarget();
                                if (random(20) == 0) {
                                    $.current?.sprite?.gotoAndStop?.(5);
                                }
                            } else {
                                safe($.current).isTangible = true;
                            }
                        } else {
                            safe($.current).hasAppeared = true;
                            $.current?.sprite?.gotoAndStop?.(5);
                            $.current?.sprite?.sprite?.gotoAndStop?.(21);
                        }
                        safe($.current).isTangible = $.current?.sprite?._currentframe != 5 || $.current?.sprite?.sprite?._currentframe > 11 && $.current?.sprite?.sprite?._currentframe < 54;
                        if ($.current?.sprite?._currentframe == 5 && ($.current?.sprite?.sprite?._currentframe == 11 || $.current?.sprite?.sprite?._currentframe == 54)) {
                            _root.playSound("Meat_jumps" + random(5) + ".wav");
                        }
                    }
                    if ($.current?.kind == Kind.Lump) {
                        safe($.current).positionX = $.current?.aimX;
                        safe($.current).positionY = $.current?.aimY;
                    }
                    if ($.current?.kind == Kind.StoneGrimace) {
                        safe($.tileValues)[$.current?.tileIndex] = 2;
                    }
                    break;
                case Kind.HangingMaw:
                    safe($.current).kind = Kind.Maw;
                    safe($.current)._visible = true;
                    safe($.current).isTangible = true;
                    if (random(10) == 0 && $.current?._visible) {
                        $.drawStain($.current?.positionX, $.current?.positionY, random(10), Math.random() * 0.5 + 0.2);
                    }
                    break;
                case Kind.Gusher:
                    if (!$.current?.isGusher) {
                        safe($.current?.sprite?.bb)._visible = false;
                    } else {
                        $.shootWhileWalking();
                    }
                    if (random(10) == 0) {
                        $.drawStain($.current?.positionX, $.current?.positionY, random(10), Math.random() * 0.5 + 0.4);
                    }
                    safe($.current).velocityX *= 0.75;
                    safe($.current).velocityY *= 0.75;
                    $.wander();
                    $.showWalking(2);
                    $.faceSideways($.current?.velocityX);
                    break;
                case Kind.MrMaw:
                    safe($.current).unusedIgnoresEnemies = true;
                    if ($.current?.linked == undefined) {
                        safe($.current).linked = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.Maw);
                        // @ts-expect-error Right: the line above has set `linked`, the compiler does not know that.
                        safe($.current?.linked).passesThroughEnemies = true;
                        safe(otherScope.other).linked = $.current;
                    } else {
                        otherScope.other = $.current?.linked;
                        if (either(!(otherScope.other?.hp > 0), random(1000) == 0)) {
                            safe($.current).splatterPending = true;
                            $.attachPicture($.current, 11);
                            safe($.current).kind = Kind.Gusher;
                            safe($.current).passesThroughEnemies = true;
                            safe($.current).hp = $.healthByKind?.[$.current?.kind];
                            $.drawStain($.current?.positionX, $.current?.positionY, random(10) + 1, Math.random() + 0.6);
                        } else {
                            safe(otherScope.other?.sprite)._xscale = $.current?.sprite?._xscale;
                            otherScope.other?.sprite?.gotoAndStop?.(6);
                            safe(otherScope.other).frame = -100;
                            safe(otherScope.other).kind = Kind.HangingMaw;
                            safe(otherScope.other).ignoresEnemies = true;
                            safe(otherScope.other).variant = 1;
                            safe($.current).fire--;
                            if ($.current?.sprite?._currentframe < 3) {
                                safe(otherScope.other).positionX = $.current?.positionX;
                                safe(otherScope.other).positionY = $.current?.positionY;
                                safe(otherScope.other).velocityX = safe(otherScope.other).velocityY = 0;
                                safe(otherScope.other)._visible = false;
                                safe(otherScope.other).isTangible = false;
                                if ($.roomFrame % 4 == 0) {
                                    if ($.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX + $.player?.velocityX * 1.5, $.player?.positionY + $.player?.velocityY * 1.5, 130)) {
                                        safe($.current).isPlayerClose = true;
                                        if ($.current?.hasClearPath) {
                                            $.distance = 14 / $.distance;
                                            safe(otherScope.other).velocityX = -$.vectorX * $.distance;
                                            safe(otherScope.other).velocityY = -$.vectorY * $.distance;
                                            $.current?.sprite?.gotoAndStop?.(6);
                                            safe($.current).fire = 30;
                                            _root.playSound("meatheadshoot" + random(3) + ".wav");
                                        }
                                    } else {
                                        safe($.current).isPlayerClose = false;
                                    }
                                }
                            }
                            if (!($.current?.sprite?._currentframe < 3)) {
                                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, otherScope.other?.positionX, otherScope.other?.positionY, 30000);
                                if ($.distance < 5 && $.current?.fire < 15) {
                                    $.current?.sprite?.gotoAndStop?.(1);
                                } else {
                                    if ($.current?.sprite?._xscale < 0) {
                                        $.vectorX = -$.vectorX;
                                    }
                                    for ($.i = 0; $.i < 9; $.i++) {
                                        $.third = $.current?.sprite?.["n" + $.i as `n${number}`];
                                        $.tmp1 = (7 - $.i) / 8;
                                        safe($.third)._x = -$.vectorX * $.tmp1;
                                        $.tmp2 = Math.abs($.i - 4);
                                        $.tmp2 = 16 - $.tmp2 * $.tmp2;
                                        $.tmp3 = 100;
                                        $.tmp2 *= Math.max(0, $.tmp3 - $.distance) / $.tmp3;
                                        safe($.third)._y = -$.vectorY * $.tmp1 - 25 + $.tmp2 + $.i - 6;
                                        safe($.third)._visible = true;
                                    }
                                    if ($.current?.sprite?._xscale < 0) {
                                        $.vectorX = -$.vectorX;
                                    }
                                    $.distance = 0.7 / $.distance;
                                    safe(otherScope.other).velocityX += $.vectorX * $.distance;
                                    safe(otherScope.other).velocityY += $.vectorY * $.distance;
                                    $.tmp1 = 0.9 + $.current?.fire * 0.0028;
                                    safe(otherScope.other).velocityX *= $.tmp1;
                                    safe(otherScope.other).velocityY *= $.tmp1;
                                    safe(otherScope.other)._visible = true;
                                    safe(otherScope.other).isTangible = true;
                                }
                            }
                        }
                    }
                case Kind.ParaBite:
                case Kind.Globin:
                case Kind.Gaper:
                    $.playsWalkerVoice = $.current?.kind != Kind.ParaBite;
                    if ($.current?.kind != Kind.MrMaw) {
                        $.tmp1 = $.playNextFrame();
                        if ($.current?.sprite?._currentframe == 6 && $.current?.kind == Kind.ParaBite) {
                            $.chooseTeleportTarget(true);
                        }
                        if ($.tmp1 == 6 && $.current?.kind == Kind.ParaBite) {
                            if ($.current?.aimX != undefined) {
                                safe($.current).positionX = $.current?.aimX;
                                safe($.current).positionY = $.current?.aimY;
                                $.current?.sprite?.gotoAndStop?.(5);
                                safe($.current).aimX = undefined;
                            }
                        }
                    }
                    if ($.current?.kind == Kind.ParaBite) {
                        safe($.current).isTangible = ($.current?.sprite?._currentframe != 5 || $.current?.sprite?.sprite?._currentframe > 3) && ($.current?.sprite?._currentframe != 6 || $.current?.sprite?.sprite?._currentframe < 7);
                        if ($.current?.sprite?._currentframe == 5 && $.current?.sprite?.sprite?._currentframe == 3 || $.current?.sprite?._currentframe == 6 && $.current?.sprite?.sprite?._currentframe == 7) {
                            _root.playSound("Meat_jumps" + random(5) + ".wav");
                        }
                    }
                    if ($.current?.sprite?._currentframe < 3) {
                        if (random(10) == 0 && $.current?.kind != Kind.Gaper) {
                            $.drawStain($.current?.positionX, $.current?.positionY, random(10), Math.random() * 0.5 + 0.2);
                        }
                        $.showWalking();
                        if ($.current?.kind == Kind.ParaBite) {
                            $.walkTo($.current, $.chaseTargetX, $.chaseTargetY, 0.8);
                        } else if ($.current?.kind == Kind.Globin) {
                            $.walkTo($.current, $.chaseTargetX, $.chaseTargetY, 0.4 + $.current?.variant * 0.35);
                        } else {
                            $.walkTo($.current, $.chaseTargetX, $.chaseTargetY, 0.6);
                        }
                        $.faceSideways($.current?.velocityX);
                        if ($.current?.kind == Kind.ParaBite) {
                            if (random(30) == 0 && !$.current?.hasClearPath) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            }
                        }
                    } else if ($.current?.variant == 2) {
                        if ($.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 200)) {
                            $.distance = 0.5 / $.distance;
                            safe($.current).velocityX += $.vectorX * $.distance;
                            safe($.current).velocityY += $.vectorY * $.distance;
                        }
                        safe($.current).velocityX *= 0.83;
                        safe($.current).velocityY *= 0.83;
                    } else {
                        safe($.current).velocityX *= 0.7;
                        safe($.current).velocityY *= 0.7;
                    }
            }
        };
        /**
         * One frame of physics for all things: moves them by their speed (slowed or frozen if needed), plays the deaths and removes what
         * is finished, finds pairs that may touch with the help of small bitmaps and collides them, pushes things out of blocked tiles,
         * then places the clips and their depths.
         */
        $.updatePhysics = function updatePhysics(): void {
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                $.tmp1 = 1;
                if ($.current?.kind < 5) {
                    if ($.playerSlowTimer > -40) {
                        $.tmp1 = Math.max(0.75, 0.5 - $.playerSlowTimer / 80);
                        if ($.playerSlowTimer > 0) {
                            safe($.current).isTimeAffected = true;
                        }
                    } else {
                        $.tmp1 = 1;
                    }
                } else if ($.enemySlowTimer > -40) {
                    $.tmp1 = Math.max(0.5, 0.5 - $.enemySlowTimer / 80);
                    if ($.enemySlowTimer > 0) {
                        safe($.current).isTimeAffected = true;
                    }
                } else if ($.current?.slowTimer > 0) {
                    safe($.current).slowTimer--;
                    safe($.current).velocityX *= 0.7;
                    safe($.current).velocityY *= 0.7;
                }
                if ($.current?.kind == Kind.Rubble || $.current?.kind == Kind.Gib) {
                    if (!(Math.abs($.current?.velocityY) > 0)) {
                        safe($.current).velocityY = $.current?.aimY * 0.7;
                    }
                }
                if (!($.current?.freezeTimer > 0) || $.fearTimer > 0) {
                    if ($.tmp1 == 1) {
                        safe($.current).positionX += $.current?.velocityX;
                        safe($.current).positionY += $.current?.velocityY;
                    } else {
                        safe($.current).positionX += $.current?.velocityX * $.tmp1;
                        safe($.current).positionY += $.current?.velocityY * $.tmp1;
                    }
                }
                safe($.current).pushX = safe($.current).pushY = safe($.current).wallHitCount = 0;
            }
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if ($.current?.isEnding) {
                    safe($.current).velocityX = safe($.current).velocityY = 0;
                    $.other = undefined;
                    if ($.current?.kind == Kind.EnemyShot) {
                        if ($.current?.carriedBomb) {
                            $.pendingExplosions?.push?.([$.current?.positionX, $.current?.positionY, true, $.current?.poisonType]);
                        } else {
                            $.other = $.createEffect("bloodsplash", $.current?.positionX, $.current?.positionY + $.current?.sprite?._y, random(360), $.current?.sprite?._xscale, $.current?.drawDepth + 123);
                            if ($.current?.tint) {
                                let isBreakable = new flash.geom.Transform($.other);
                                safe(isBreakable).colorTransform = $.current?.tint;
                            }
                            if ($.blackBloodMode == 2) {
                                $.setTint($.other, 0, 0, 0, 0, 0, 0);
                            }
                        }
                        safe($.current).isFinished = true;
                    }
                    switch ($.current?.kind) {
                        case Kind.Player:
                            break;
                        case Kind.MonstroII:
                        case Kind.Monstro:
                            $.current?.sprite?.gotoAndStop?.(5);
                            $.other = $.current?.sprite?.sprite;
                            if ($.other?._currentframe < 66 && $.roomFrame % 10 == 0) {
                                safe($.current).isEarlyBurst = $.other?._currentframe < 55;
                                $.burstThing?.();
                            }
                            break;
                        case Kind.Pickup:
                            $.other = $.current?.sprite?.sprite?.sprite;
                            break;
                        case Kind.Tear:
                            if ($.current?.carriedBomb) {
                                safe($.current).splatColor = 30;
                                safe($.current).poisonDuration = true;
                                safe($.current).keepsFrameOnDeath = true;
                                safe($.current).kind = Kind.Bomb;
                                $.attachPicture($.current, 4);
                                $.current?.sprite?.gotoAndStop?.(5);
                                $.other = undefined;
                                break;
                            }
                        case Kind.EnemyShot:
                            if (!$.current?.hasPlayedEndSound) {
                                safe($.current).hasPlayedEndSound = true;
                                _root.playSound("TearImpacts" + random(3) + ".mp", 85);
                            }
                        case Kind.Rubble:
                        case Kind.Gib:
                            // @ts-expect-error Superfluous: always true, bombs are not in the list above.
                            if ($.current?.kind != Kind.Bomb) {
                                if (!$.current?.didStartSplash) {
                                    safe($.current).didStartSplash = true;
                                    safe($.current?.sprite)._rotation = random(360);
                                }
                                if (random(30) == 0) {
                                    $.drawStain($.current?.positionX, $.current?.positionY, $.current?.splatColor + 1 + random(10), Math.random() * 0.8 + 0.1);
                                }
                                $.other = $.current?.sprite;
                            }
                            break;
                        case Kind.LarryJr:
                            if (!(_root.roomLayouts?.[_root.currentRoom] > 0)) {
                                $.tmp1 = true;
                                for ($.k of keys($.things)) {
                                    $.other = $.things?.[$.k];
                                    if ($.other?.kind == Kind.LarryJr && !$.other?.isEnding) {
                                        $.tmp1 = false;
                                    }
                                }
                                if ($.tmp1) {
                                    safe($.current).wasLastSegment = true;
                                }
                            }
                        default:
                            if ($.current?.kind == Kind.Embryo) {
                                $.current?.sprite?.gotoAndStop?.(14);
                            } else if ($.current?.kind == Kind.BlastocystSmall) {
                                $.current?.sprite?.gotoAndStop?.(12);
                            } else if ($.current?.kind == Kind.FistulaSmall) {
                                $.current?.sprite?.gotoAndStop?.(9);
                            } else if ($.current?.kind == Kind.FistulaMedium) {
                                $.current?.sprite?.gotoAndStop?.(6);
                            } else if ($.current?.kind == Kind.Chub) {
                                $.current?.sprite?.gotoAndStop?.($.current?.segmentNumber + 6);
                            } else if (!$.current?.keepsFrameOnDeath) {
                                $.current?.sprite?.gotoAndStop?.(3);
                            }
                            $.other = $.current?.sprite?.sprite;
                            if ($.current?.kind == Kind.Chub) {
                                if ($.other?._currentframe > 70 - $.current?.segmentNumber * 18 && $.other?._currentframe < 84 - $.current?.segmentNumber * 21 && $.roomFrame % 5 == 0) {
                                    $.drawStain($.current?.positionX, $.current?.positionY, random(10) + 1 + $.current?.splatColor, 1 + Math.random() * 2);
                                    $.burstThing?.();
                                }
                            } else if ($.current?.kind == Kind.Gurdy) {
                                if ($.other?._currentframe < 80 && $.roomFrame % 7 == 0) {
                                    $.drawStain($.current?.positionX, $.current?.positionY, random(10) + 1 + $.current?.splatColor, 1 + Math.random() * 3.5);
                                    $.burstThing?.();
                                }
                            } else if (!$.current?.isDeathHandled) {
                                safe($.current).isDeathHandled = true;
                                $.burstThing?.();
                            }
                            $.tmp1 = Math.random() * 0.7 + 0.4;
                            if ($.current?.kind == Kind.Pooter) {
                                $.tmp1 *= 0.7;
                            }
                            if (!($.other?._currentframe > 3)) {
                                $.drawStain($.current?.positionX, $.current?.positionY, random(10) + 1 + $.current?.splatColor, $.tmp1);
                            }
                    }
                    if ($.other?._currentframe == $.other?._totalframes && $.other?._alpha) {
                        safe($.current).isFinished = true;
                    } else {
                        $.other?.nextFrame?.();
                    }
                    safe($.current?.shadow)._visible = false;
                }
            }
            for ($.index = 0; $.index < $.things?.length; $.index++) {
                $.current = $.things?.[$.index];
                if ($.current?.sprite?.isFinished || $.current?.isFinished || !($.current?.kind > -10)) {
                    if ($.current?.kind == Kind.Bomb) {
                        if (_root.saveFile?.data?.bomb > 100) {
                            safe(_root.unlocks)[Unlock.MrMega] = true;
                        }
                    }
                    // BUG OF THE ORIGINAL: The loop goes on by one although the next thing has moved up to the place of the removed one.
                    // Effect: The thing behind a removed one is left out, so of two finished neighbours the second one disappears a frame
                    // later.
                    if (settings.fixBugs) {
                        $.things?.splice?.($.index, 1);
                        $.index--;
                    } else {
                        $.things?.splice?.($.index, 1);
                    }
                    removeMovieClip($.current);
                    $.current?.swapDepths?.(87);
                }
            }
            for ($.index = 0; $.index < $.things?.length; $.index++) {
                $.current = $.things?.[$.index];
                safe($.current).hasBumped = false;
            }
            $.startProfiling(3);
            $.thingGrid?.fillRect?.($.thingGrid?.rectangle, 0);
            $.playerSideGrid?.fillRect?.($.playerSideGrid?.rectangle, 0);
            $.testedPairs?.fillRect?.($.testedPairs?.rectangle, 0);
            $.index = 0;
            $.playerOnlyThings = [];
            $.unusedThingList = [];
            while ($.index < $.things?.length) {
                $.current = $.things?.[$.index];
                if (eq($.current, $.player)) {
                    $.playerIndex = $.index;
                }
                $.index++;
                if ($.current?.kind > 3) {
                    if (($.current?.ignoresEnemies || $.current?.passesThroughEnemies) && $.current?.isTangible && !$.current?.isEnding) {
                        $.tmp1 = $.getGridCell($.current?.positionX, $.current?.positionY, -0.5, -0.5);
                        $.addToPassiveGrid([int($.tmp1?.[0] + $.gridCellCapacity), int($.tmp1?.[1])], $.index);
                        $.addToPassiveGrid([int($.tmp1?.[0] + $.gridCellCapacity), int($.tmp1?.[1] + 1)], $.index);
                        $.addToPassiveGrid([int($.tmp1?.[0]), int($.tmp1?.[1])], $.index);
                        $.addToPassiveGrid([int($.tmp1?.[0]), int($.tmp1?.[1] + 1)], $.index);
                    } else if ($.current?.hitsOnlyPlayer && $.current?.isTangible && !$.current?.isEnding) {
                        $.playerOnlyThings?.push?.($.index - 1);
                    } else if ($.current?.isTangible && !$.current?.isEnding) {
                        $.tmp1 = $.getGridCell($.current?.positionX, $.current?.positionY, -0.5, -0.5);
                        $.addToGrid([int($.tmp1?.[0] + $.gridCellCapacity), int($.tmp1?.[1])], $.index);
                        $.addToGrid([int($.tmp1?.[0] + $.gridCellCapacity), int($.tmp1?.[1] + 1)], $.index);
                        $.addToGrid([int($.tmp1?.[0]), int($.tmp1?.[1])], $.index);
                        $.addToGrid([int($.tmp1?.[0]), int($.tmp1?.[1] + 1)], $.index);
                    }
                }
            }
            $.gridPixelWidth = $.collisionColumns * $.gridCellCapacity;
            for ($.i = 1; $.i < $.gridPixelWidth; $.i += $.gridCellCapacity) {
                for ($.n = 1; $.n < $.collisionRows; $.n++) {
                    for ($.j = 0; $.j < $.gridCellCapacity && $.thingGrid?.getPixel?.($.i + $.j, $.n) != 0; $.j++) {
                        $.index = $.thingGrid?.getPixel?.($.i + $.j, $.n) - 1;
                        for ($.otherSlot = $.j + 1; $.otherSlot < $.gridCellCapacity && $.thingGrid?.getPixel?.($.i + $.otherSlot, $.n) != 0; $.otherSlot++) {
                            $.k = $.thingGrid?.getPixel?.($.i + $.otherSlot, $.n) - 1;
                            $.collideThings($.index, $.k);
                            if (gone($)) return;
                        }
                    }
                }
            }
            $.unusedLateThingList = [];
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if ($.current?.isTangible && !$.current?.passesThroughEnemies) {
                    if ($.current?.kind < 5 || $.current?.kind == Kind.Poky || $.current?.kind == Kind.Chub) {
                        $.tmp1 = $.getGridCell($.current?.positionX, $.current?.positionY);
                        $.i = $.tmp1?.[0];
                        $.n = $.tmp1?.[1];
                        for ($.j = 0; $.j < $.gridCellCapacity && $.playerSideGrid?.getPixel?.($.i + $.j, $.n) != 0; $.j++) {
                            $.k = $.playerSideGrid?.getPixel?.($.i + $.j, $.n) - 1;
                            $.collideThings($.index, $.k);
                            if (gone($)) return;
                        }
                        if ($.current?.kind < 5) {
                            for ($.j = 0; $.j < $.gridCellCapacity && $.thingGrid?.getPixel?.($.i + $.j, $.n) != 0; $.j++) {
                                $.k = $.thingGrid?.getPixel?.($.i + $.j, $.n) - 1;
                                $.collideThings($.index, $.k);
                                if (gone($)) return;
                            }
                        }
                    }
                }
            }
            for ($.i of keys($.playerOnlyThings)) {
                $.k = $.playerOnlyThings?.[$.i];
                $.index = $.playerIndex;
                $.collideThings($.index, $.k);
                if (gone($)) return;
                for ($.j of keys($.orbitalIndices)) {
                    $.index = $.orbitalIndices?.[$.j];
                    $.collideThings($.index, $.k);
                    if (gone($)) return;
                }
            }
            $.stopProfiling(3);
            if ($.orbitalIndices?.length > 2) {
                $.orbitalSpacing = 0.6666666666666666;
            } else {
                $.orbitalSpacing = 1;
            }
            $.orbitalIndices = [];
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                safe($.current).velocityX += $.current?.pushX;
                safe($.current).velocityY += $.current?.pushY;
                safe($.current).pushX = safe($.current).pushY = safe($.current).wallHitCount = 0;
            }
            $.startProfiling(4);
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if (!$.current?.ignoresWalls && !$.current?.isEnding) {
                    $.tmp1 = $.current?.kind > 2;
                    if (eq($.current, $.player) || $.current?.kind == Kind.Charger || $.current?.kind == Kind.Leech || $.current?.kind == Kind.Brain || $.current?.kind == Kind.Poky) {
                        $.tmp1 = !$.getAlignedDistance($.current?.positionX, $.current?.positionY, 320, 280, 1000) || $.ponyGraceTimer > 0;
                    }
                    if ($.current?.kind == Kind.Satan) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                    } else if ($.current?.kind < 67 && $.current?.kind > 62 || $.current?.kind == Kind.HorsemanHead) {
                        safe($.current).positionY = Math.min(410, Math.max(170, $.current?.positionY));
                    } else if ($.current?.hasFlyMovement) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                        safe($.current).positionY = Math.min(410, Math.max(180, $.current?.positionY));
                    } else if ($.tmp1 && !$.current?.isScythe && !$.current?.isHorse && $.current?.kind != Kind.EnemyShot && !(!($.current?.kind < 63) && !($.current?.kind > 66))) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                        safe($.current).positionY = Math.min(417, Math.max(145, $.current?.positionY));
                        if (eq($.current, $.player)) {
                            if ($.current?.positionX == 580 || $.current?.positionX == 60 || $.current?.positionX == 417 || $.current?.positionX == 145) {
                                if ($.ponyChargeTimer < 90) {
                                    $.ponyChargeTimer = undefined;
                                    safe($.current).velocityX *= 0.6;
                                    safe($.current).velocityY *= 0.6;
                                }
                                $.tmp1 = $.getTileAt($.current?.positionX, $.current?.positionY);
                                if ($.tileValues?.[$.tmp1] > 1 && !($.ponyGraceTimer > 0)) {
                                    $.ignoredTile = $.tmp1;
                                }
                            }
                        }
                    }
                    if (eq($.current, $.player)) {
                        if ($.ignoredTile) {
                            $.getTilePosition($.ignoredTile);
                            if ($.getDistanceWithin($.vectorX, $.vectorY, $.current?.positionX, $.current?.positionY, 35)) {
                                $.ignoredTileValue = $.tileValues?.[$.ignoredTile];
                                safe($.tileValues)[$.ignoredTile] = 0;
                            } else {
                                $.ignoredTile = undefined;
                            }
                        }
                    }
                    $.tmp1 = $.current?.positionX;
                    $.tmp2 = $.current?.positionY;
                    $.tmp5 = $.tmp6 = 0;
                    $.reach = $.radii?.[$.current?.kind] + 2;
                    $.aux1 = $.current?.kind;
                    if (eq($.current, $.player)) {
                        if ($.ladderTile != undefined) {
                            if ($.tileValues?.[$.ladderTile] == 3) {
                                safe($.tileValues)[$.ladderTile] = 0;
                            }
                        }
                    }
                    if ($.current?.isProjectile) {
                        if ($.current?._alpha > 50 && $.current?.shooterKind != Kind.Satan && !$.current?.isKnife) {
                            if ($.blocksShot($.tmp1, $.tmp2)) {
                                $.tmp3 = false;
                                for ($.i of keys($.edgePointsX?.[$.aux1])) {
                                    $.tmp3 = !$.tmp3;
                                    if ($.tmp3) {
                                        if ($.blocksShot($.tmp1 + $.edgePointsX?.[$.aux1]?.[$.i], $.tmp2 + $.edgePointsY?.[$.aux1]?.[$.i])) {
                                            $.tmp5 += $.edgePointsX?.[$.aux1]?.[$.i];
                                            $.tmp6 += $.edgePointsY?.[$.aux1]?.[$.i];
                                        }
                                    }
                                }
                                $.tmp3 = true;
                                if (either(Math.abs($.tmp5) > 0, Math.abs($.tmp6) > 0) || $.current?.hasBumped) {
                                    for ($.i of keys($.edgePointsX?.[$.aux1])) {
                                        $.tmp3 = !$.tmp3;
                                        if ($.tmp3) {
                                            if ($.blocksShot($.tmp1 + $.edgePointsX?.[$.aux1]?.[$.i], $.tmp2 + $.edgePointsY?.[$.aux1]?.[$.i])) {
                                                $.tmp5 += $.edgePointsX?.[$.aux1]?.[$.i];
                                                $.tmp6 += $.edgePointsY?.[$.aux1]?.[$.i];
                                            }
                                        }
                                    }
                                }
                            }
                        } else if (random(10) == 0 || $.current?.isKnife) {
                            $.damageTile($.getTileAt($.current?.positionX, $.current?.positionY));
                        }
                    } else if ($.current?.isFlying) {
                        $.tmp3 = false;
                        for ($.i of keys($.edgePointsX?.[$.aux1])) {
                            $.tmp3 = !$.tmp3;
                            if ($.tmp3) {
                                if ($.blocksFlyer($.tmp1 + $.edgePointsX?.[$.aux1]?.[$.i], $.tmp2 + $.edgePointsY?.[$.aux1]?.[$.i])) {
                                    $.tmp5 += $.edgePointsX?.[$.aux1]?.[$.i];
                                    $.tmp6 += $.edgePointsY?.[$.aux1]?.[$.i];
                                }
                            }
                        }
                        $.tmp3 = true;
                        if (either(Math.abs($.tmp5) > 0, Math.abs($.tmp6) > 0) || $.current?.hasBumped) {
                            for ($.i of keys($.edgePointsX?.[$.aux1])) {
                                $.tmp3 = !$.tmp3;
                                if ($.tmp3) {
                                    if ($.blocksFlyer($.tmp1 + $.edgePointsX?.[$.aux1]?.[$.i], $.tmp2 + $.edgePointsY?.[$.aux1]?.[$.i])) {
                                        $.tmp5 += $.edgePointsX?.[$.aux1]?.[$.i];
                                        $.tmp6 += $.edgePointsY?.[$.aux1]?.[$.i];
                                    }
                                }
                            }
                        }
                    } else {
                        $.tmp3 = false;
                        for ($.i of keys($.edgePointsX?.[$.aux1])) {
                            $.tmp3 = !$.tmp3;
                            if ($.tmp3) {
                                if ($.blocksWalker($.tmp1 + $.edgePointsX?.[$.aux1]?.[$.i], $.tmp2 + $.edgePointsY?.[$.aux1]?.[$.i])) {
                                    $.tmp5 += $.edgePointsX?.[$.aux1]?.[$.i];
                                    $.tmp6 += $.edgePointsY?.[$.aux1]?.[$.i];
                                }
                            }
                        }
                        $.tmp3 = true;
                        if (either(Math.abs($.tmp5) > 0, Math.abs($.tmp6) > 0) || $.current?.hasBumped) {
                            for ($.i of keys($.edgePointsX?.[$.aux1])) {
                                $.tmp3 = !$.tmp3;
                                if ($.tmp3) {
                                    if ($.blocksWalker($.tmp1 + $.edgePointsX?.[$.aux1]?.[$.i], $.tmp2 + $.edgePointsY?.[$.aux1]?.[$.i])) {
                                        $.tmp5 += $.edgePointsX?.[$.aux1]?.[$.i];
                                        $.tmp6 += $.edgePointsY?.[$.aux1]?.[$.i];
                                    }
                                }
                            }
                        }
                    }
                    if (either(Math.abs($.tmp5) > 0, Math.abs($.tmp6) > 0)) {
                        if ($.current?.kind == Kind.EnemyShot) {
                            safe($.current).isEnding = true;
                        }
                        if (eq($.current, $.player) && $.roomFrame > 20) {
                            if ($.ponyChargeTimer < 90) {
                                $.ponyChargeTimer = undefined;
                                safe($.current).velocityX *= 0.6;
                                safe($.current).velocityY *= 0.6;
                            }
                            $.tmp1 = $.tmp6 * $.current?.velocityY + $.tmp5 * $.current?.velocityX;
                            safe($.current).velocityX *= 0.88;
                            safe($.current).velocityY *= 0.88;
                            if ($.tmp1 > 0 || $.pushingUntil > $.roomFrame) {
                                if ($.tmp1 > 0) {
                                    $.pushingUntil = $.roomFrame + 4;
                                }
                                safe($.current).isPushingObstacle = true;
                                if (!($.slideAxisUntil > $.roomFrame)) {
                                    $.slideAxisUntil = $.roomFrame + 10;
                                    if (Math.abs($.tmp5) > Math.abs($.tmp6)) {
                                        $.idleMoveXFrame = 0;
                                        $.idleMoveYFrame = 1;
                                    } else {
                                        $.idleMoveYFrame = 0;
                                        $.idleMoveXFrame = 1;
                                    }
                                }
                            }
                        }
                        if ($.current?.kind == Kind.Tear && !$.current?.isEnding) {
                            safe($.current).isEnding = true;
                            $.aux2 = 10 / $.getVectorLength($.current?.velocityX, $.current?.velocityY);
                            $.aux2 = $.getTileAt($.current?.positionX + $.current?.velocityX * $.aux2, $.current?.positionY + $.current?.velocityY * $.aux2);
                            $.aux1 = $.current?.damage > 5;
                            if (!$.damageTile($.aux2, $.aux1)) {
                                if (!$.damageTile($.getTileAt($.current?.positionX + 10, $.current?.positionY), $.aux1)) {
                                    if (!$.damageTile($.getTileAt($.current?.positionX, $.current?.positionY + 10), $.aux1)) {
                                        if (!$.damageTile($.getTileAt($.current?.positionX - 10, $.current?.positionY), $.aux1)) {
                                            // BUG OF THE ORIGINAL: The bracket is in the wrong place: the strength is passed to `getTileAt`
                                            // instead of `damageTile`. Effect: The last of the five tiles around a tear is never damaged
                                            // with the strength of a strong tear.
                                            if (settings.fixBugs) {
                                                $.damageTile($.getTileAt($.current?.positionX, $.current?.positionY - 10), $.aux1);
                                            } else {
                                                $.damageTile($.getTileAt($.current?.positionX, $.current?.positionY - 10, $.aux1));
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        $.unusedRadius = $.radii?.[$.current?.kind] * 3.141592653589793 / 180;
                        $.tmp7 = Math.sqrt($.tmp5 * $.tmp5 + $.tmp6 * $.tmp6);
                        $.tmp5 /= $.tmp7;
                        $.tmp6 /= $.tmp7;
                        if ($.current?.rotn != undefined) {
                            safe($.current).wallAngle = Math.atan(-$.tmp5 / $.tmp6) / 3.141592653589793 * 180;
                            if (!($.tmp6 < 0)) {
                                safe($.current).wallAngle += 180;
                            }
                            safe($.current).rotn = 3;
                        }
                        $.tmp8 = -$.tmp5 * $.current?.velocityX - $.tmp6 * $.current?.velocityY;
                        if ($.tmp8 < 0) {
                            safe($.current).wallHitCount++;
                            safe($.current).hasBumped = true;
                            $.tmp9 = $.tmp8 * 1.8 - 0.1;
                            if ($.tmp9 < -10) {
                                // BUG OF THE ORIGINAL: `_root` is missing: the function belongs to the main timeline, the room has none of
                                // this name. Effect: None any more: the movie has no sounds `bh` and `mh` either, so these bumps would be
                                // silent anyway. Not repaired: there is nothing to play.
                                // @ts-expect-error
                                $.playSound?.("mh");
                            }
                            safe($.current).velocityX += $.tmp5 * $.tmp9;
                            safe($.current).velocityY += $.tmp6 * $.tmp9;
                            $.reach = Math.sqrt($.current?.velocityX * $.current?.velocityX + $.current?.velocityY * $.current?.velocityY);
                            $.hitRadius = $.radii?.[$.current?.kind];
                            if ($.reach > 0 && $.tmp8 < 0) {
                                $.tmp1 = $.current?.positionX;
                                $.tmp2 = $.current?.positionY;
                                if ($.current?.isProjectile) {
                                    if ($.current?.kind == Kind.Pooter || $.current?.kind == Kind.Fly) {
                                        $.hitRadius = 5;
                                    }
                                    for ($.aux2 = $.hitRadius - 10; !$.blocksShot($.tmp1 + $.tmp5 * $.aux2, $.tmp2 + $.tmp6 * $.aux2) && $.aux2 < $.hitRadius + 10; $.aux2 += 4) {
                                    }
                                    for ($.aux2 -= 4; !$.blocksShot($.tmp1 + $.tmp5 * $.aux2, $.tmp2 + $.tmp6 * $.aux2) && $.aux2 < $.hitRadius + 10; $.aux2 += 0.5) {
                                    }
                                } else if ($.current?.isFlying) {
                                    for ($.aux2 = $.hitRadius - 10; !$.blocksFlyer($.tmp1 + $.tmp5 * $.aux2, $.tmp2 + $.tmp6 * $.aux2) && $.aux2 < $.hitRadius + 10; $.aux2 += 4) {
                                    }
                                    for ($.aux2 -= 4; !$.blocksFlyer($.tmp1 + $.tmp5 * $.aux2, $.tmp2 + $.tmp6 * $.aux2) && $.aux2 < $.hitRadius + 10; $.aux2 += 0.5) {
                                    }
                                } else {
                                    for ($.aux2 = $.hitRadius - 10; !$.blocksWalker($.tmp1 + $.tmp5 * $.aux2, $.tmp2 + $.tmp6 * $.aux2) && $.aux2 < $.hitRadius + 10; $.aux2 += 4) {
                                    }
                                    for ($.aux2 -= 4; !$.blocksWalker($.tmp1 + $.tmp5 * $.aux2, $.tmp2 + $.tmp6 * $.aux2) && $.aux2 < $.hitRadius + 10; $.aux2 += 0.5) {
                                    }
                                }
                                $.aux2 -= $.hitRadius;
                                if ($.aux2 > 0) {
                                    $.aux2 = 0;
                                } else {
                                    $.aux2 *= Math.max(0.2 - $.aux2 * 0.05, 1);
                                }
                                safe($.current).positionX += $.tmp5 * $.aux2;
                                safe($.current).positionY += $.tmp6 * $.aux2;
                                $.tmp8 = -$.tmp8 / $.reach;
                                $.tmp8 = 1 - $.tmp8 * 0.5;
                                safe($.current).velocityX *= $.tmp8;
                                safe($.current).velocityY *= $.tmp8;
                            }
                        }
                    }
                    if ($.ignoredTileValue) {
                        safe($.tileValues)[$.ignoredTile] = $.ignoredTileValue;
                        $.ignoredTileValue = undefined;
                    }
                    if ($.current?.wallHitCount > 0) {
                        safe($.current).velocityX += $.current?.pushX / $.current?.wallHitCount;
                        safe($.current).velocityY += $.current?.pushY / $.current?.wallHitCount;
                    }
                    if (eq($.current, $.player)) {
                        if ($.ladderTile != undefined) {
                            if ($.tileValues?.[$.ladderTile] == 0) {
                                safe($.tileValues)[$.ladderTile] = 3;
                            }
                        }
                    }
                }
            }
            for ($.index = 0; $.index < $.things?.length; $.index++) {
                $.current = $.things?.[$.index];
                if ($.current?.hasLaser) {
                    $.other = $.current?.sprite?.beam;
                    if (Math.abs($.current?.aimX) > Math.abs($.current?.aimY)) {
                        $.tmp1 = $.laserLength;
                    } else {
                        $.tmp1 = $.laserLength;
                    }
                    safe($.other)._yscale = $.tmp1;
                    safe($.other)._xscale = $.laserDamage * 30;
                }
                safe($.current)._x = $.current?.positionX;
                safe($.current)._y = $.current?.positionY;
                if ($.current?.kind == Kind.LarryJr) {
                } else {
                    if ($.current?.wormSegment) {
                        if ($.current?.sprite?._y > 10) {
                            $.other = $.scolexSegments?.[1];
                            safe($.current)._y = Math.min($.current?._y, $.other?.savedY);
                        }
                    }
                    if ($.current?.kind == Kind.Tear) {
                        $.applyHeight(!$.current?.isNumberOneTear);
                    } else if ($.current?.kind == Kind.Rubble || $.current?.kind == Kind.Gib || $.current?.kind == Kind.EnemyShot) {
                        $.applyHeight();
                    }
                    if (!$.current?.nod) {
                        safe($.current).drawDepth = Math.max($.index, Math.round($.current?.positionY) * 100 + 10030 + $.index);
                        if ($.current?.kind == Kind.Chub) {
                            safe($.current).drawDepth += 2500 - $.current?.segmentNumber * 1000;
                        }
                        if ($.current?.kind == Kind.Pickup && $.current?.sprite?._currentframe == 9) {
                            safe($.current).drawDepth -= 2500;
                        }
                        if ($.current?.kind == Kind.HangingMaw) {
                            safe($.current).drawDepth += 2500;
                        }
                        if ($.current?.wormSegment) {
                            if ($.current?.wormSegment == 7) {
                                safe($.current).drawDepth += 1000;
                            } else {
                                safe($.current).drawDepth -= Math.max(-30, $.current?.sprite?._y) * 200;
                            }
                        }
                        if ($.current?.kind == Kind.Player && $.current?.isEnding) {
                            safe($.current).drawDepth += 100000000;
                        }
                        if ($.current?.hasFlyMovement && $.hasGurdy) {
                            safe($.current).drawDepth += 6000;
                        }
                        $.current?.swapDepths?.($.current?.drawDepth);
                    }
                    if ($.current?.subtype) {
                        $.current?.sprite?.sprite?.sprite?.sprite?.sprite?.p?.gotoAndStop?.($.current?.subtype);
                        $.current?.sprite?.sprite?.sprite?.sprite?.p?.gotoAndStop?.($.current?.subtype);
                        $.current?.sprite?.sprite?.sprite?.p?.gotoAndStop?.($.current?.subtype);
                        $.current?.sprite?.sprite?.p?.gotoAndStop?.($.current?.subtype);
                    }
                }
            }
            $.stopProfiling(4);
        };
        /**
         * Lets Isaac show a thumb: down (frame 10) if the parameter is true, up (frame 9) otherwise, with the voice if hasEmotionSound
         * is on.
         */
        $.showThumb = function showThumb(isDown: boolean): void {
            if (isDown) {
                if ($.hasEmotionSound) {
                    _root.playSound("thumbs down.wav");
                }
                $.player?.sprite?.gotoAndStop?.(10);
            } else {
                if ($.hasEmotionSound) {
                    _root.playSound("thumbsup.wav");
                }
                $.player?.sprite?.gotoAndStop?.(9);
            }
        };
        /**
         * Plays the laser sound of the handled thing, which depends on its kind, unless it had a laser within the last 27 frames. Every
         * call renews that time, so a lasting beam is heard once.
         */
        $.playLaserSound = function playLaserSound(): void {
            if (!($.current?.laserSoundFrame + 27 > $.roomFrame)) {
                if ($.current?.kind == Kind.Satan) {
                    _root.playSound("hand lasers.mp");
                } else if ($.current?.kind == Kind.Player || $.current?.kind == Kind.MonstroII || $.current?.kind == Kind.Gluttony) {
                    _root.playSound("Blood_Laser_Large.mp");
                } else if ($.current?.kind == Kind.Eye) {
                    _root.playSound("RedLightning_Zap_" + random(3) + ".mp");
                } else {
                    _root.playSound("Blood_Laser" + random(2) + ".mp");
                }
            }
            safe($.current).laserSoundFrame = $.roomFrame;
        };
        /**
         * Fires a laser from the handled thing in any direction, for one frame, and hurts what it crosses: Isaac by 1, others by 22
         * (bosses only if Isaac is the shooter). The angle is in radians, 0 points down. Walls do not stop it. Leaves cosine and sine of
         * the angle in vectorX and vectorY.
         */
        $.fireLaserAtAngle = function fireLaserAtAngle(angle: number): void {
            $.playLaserSound();
            $.vectorX = Math.cos(angle);
            $.vectorY = Math.sin(angle);
            for ($.k of keys($.things)) {
                $.other = $.things?.[$.k];
                if (!eq($.other?.kind, $.current?.kind) && !$.other?.isEnding && ($.other?.isTangible || $.other?.kind == Kind.LarryJr) && $.other?.kind != Kind.MomsHeart && !$.other?.isProjectile) {
                    $.tmp4 = $.current?.positionX - $.other?.positionX;
                    $.tmp5 = $.current?.positionY - $.other?.positionY;
                    $.tmp2 = $.getComponentAlong($.tmp4, $.tmp5, $.vectorX, $.vectorY, -$.vectorY, $.vectorX);
                    if (Math.abs($.tmp2) < $.radii?.[$.other?.kind] + 5) {
                        if ($.getComponentAlong($.tmp4, $.tmp5, -$.vectorY, $.vectorX, $.vectorX, $.vectorY) < 0) {
                            if (eq($.other, $.player)) {
                                $.hurtPlayer(1, $.current?.kind);
                            } else if (eq($.current, $.player) || !$.other?.isLivingBoss) {
                                $.hurtThing($.other, 22);
                            }
                        }
                    }
                }
            }
        };
        /**
         * One frame of a laser along the direction aimX/aimY of the shooter, damages things and tiles in its way. Without a mode it is
         * the thick beam of Shoop da Whoop, Brimstone and enemies; with a mode it is the thin beam of Technology that ends at rocks
         * unless Isaac has the Ouija Board (5 = Technology 2, 2 = a familiar whose damage is already set). With dealsDamage false only
         * the length and the strength are worked out; left out it counts as true.
         */
        $.fireLaser = function fireLaser(shooter: Thing, thinBeamMode: boolean | number): void {
            if (!thinBeamMode) {
                $.playLaserSound();
            }
            if (($.roomFrame + shooter?.index) % 2 == 0 || eq(shooter, $.player) && $.itemCounts?.[Item.Brimstone] || thinBeamMode) {
                if (thinBeamMode) {
                    $.tmp1 = shooter?.positionX;
                    $.tmp2 = shooter?.positionY;
                    $.laserLength = 700;
                    for ($.i = 1; $.i < 700; $.i += 10) {
                        $.tmp1 += shooter?.aimX * 10;
                        $.tmp2 += shooter?.aimY * 10;
                        $.tmp3 = $.getTileAt($.tmp1, $.tmp2);
                        if (!($.tileValues?.[$.tmp3] < 1) && $.tileValues?.[$.tmp3] != 3 && (!$.itemCounts?.[Item.OuijaBoard] || !$.itemCounts?.[Item.Technology]) || $.tmp2 < 140 || $.tmp2 > 440 || $.tmp1 > 615 || $.tmp1 < 40) {
                            $.laserLength = $.i;
                            $.i = 1000;
                        }
                    }
                    $.laserOriginX = shooter?.positionX;
                    $.laserOriginY = shooter?.positionY;
                }
                if (thinBeamMode != 2) {
                    $.laserDamage = $.getTearDamage();
                    if ($.itemCounts?.[Item.TheInnerEye]) {
                        $.laserDamage *= 3;
                    }
                    if ($.itemCounts?.[Item.ALumpOfCoal]) {
                        $.laserDamage += 2;
                    }
                    $.debugMessage = $.laserDamage;
                    if ($.itemCounts?.[Item.Brimstone]) {
                        $.laserLength = 10000;
                        $.laserDamage *= 3;
                        if ($.itemCounts?.[Item.ChocolateMilk]) {
                            $.brimstoneCharge = Math.max(0.1, Math.min(1, ($.roomFrame - $.lastChargeStart) / 60));
                            $.laserDamage *= $.brimstoneCharge;
                            $.debugMessage += " " + $.lastChargeStart;
                            $.debugMessage += " " + $.brimstoneCharge;
                        }
                    }
                    _root.tearDamage = $.laserDamage;
                }
                for ($.k of keys($.things)) {
                    $.other = $.things?.[$.k];
                    if (!eq($.other?.kind, shooter?.kind) && (shooter?.kind != Kind.Familiar || !eq($.other, $.player)) && !$.other?.isEnding && $.other?.isTangible && !$.other?.isProjectile) {
                        if ($.healthByKind?.[$.other?.kind] > 0) {
                            $.tmp1 = false;
                            $.vectorX = shooter?.positionX - $.other?.positionX;
                            $.vectorY = shooter?.positionY - $.other?.positionY;
                            if (thinBeamMode) {
                                $.tmp2 = 5;
                            } else {
                                $.tmp2 = 25;
                            }
                            if (eq($.other, $.player)) {
                                $.tmp2 = 10;
                            }
                            $.tmp2 += $.radii?.[$.other?.kind];
                            if (Math.abs(shooter?.aimX) > Math.abs(shooter?.aimY)) {
                                if (Math.abs($.vectorY) < $.tmp2) {
                                    if ($.vectorX * shooter?.aimX < 0) {
                                        $.tmp1 = true;
                                    }
                                }
                            } else if (Math.abs($.vectorX) < $.tmp2) {
                                if ($.vectorY * shooter?.aimY < 0) {
                                    $.tmp1 = true;
                                }
                            }
                            if ($.tmp1) {
                                if (eq($.other, $.player)) {
                                    $.hurtPlayer(0.5, shooter?.kind);
                                } else if (thinBeamMode || !thinBeamMode && eq(shooter, $.player) && $.itemCounts?.[Item.Brimstone]) {
                                    if ($.getVectorLength($.vectorX, $.vectorY) - 20 < $.laserLength) {
                                        $.hurtThing($.other, $.laserDamage);
                                        $.applyTearEffects($.other);
                                    }
                                } else if (shooter?.kind != Kind.Vis && ($.other?.kind != Kind.Satan || eq(shooter, $.player))) {
                                    $.hurtThing($.other, 22);
                                }
                            }
                        }
                    }
                }
                $.tmp1 = 1000;
                if (thinBeamMode) {
                    $.tmp1 = $.laserLength + 10;
                }
                for ($.k = 0; $.k < $.tmp1; $.k += 10) {
                    $.damageTile($.getTileAt(shooter?.positionX + shooter?.aimX * $.k, shooter?.positionY + shooter?.aimY * $.k), thinBeamMode && $.laserDamage > 5);
                }
            }
        };
        /**
         * Handles the tile in the direction Isaac walks: breaks it with the Notched Axe, The Nail or while invincible, opens a key block
         * after pushing it for some frames, notes the tile for the doors with a lock and lays or removes The Ladder. Expects Isaac to be
         * the handled thing.
         */
        $.interactWithTileAhead = function interactWithTileAhead(): void {
            $.pushedTile = false;
            if ($.unlockProgress > 0) {
                $.unlockProgress -= 0.2;
            }
            if (_root.keys > 0 || $.itemCounts?.[Item.TheLadder] || $.demonForm > 0 || _root.coins > 0 || $.unicornTimer > 0) {
                $.tmp1 = $.tileSize / $.getVectorLength($.player?.velocityX, $.player?.velocityY);
                $.tmp3 = $.getTileAt($.player?.positionX + $.player?.velocityX * $.tmp1, $.player?.positionY + $.player?.velocityY * $.tmp1);
                $.getTilePosition($.tmp3);
                safe($.current).kind = Kind.Bomb;
                if ($.tileValues?.[$.tmp3] == 1 && $.demonForm > 0) {
                    $.destroyCell($.tmp3, $.current?.velocityX, $.current?.velocityY);
                } else if ($.demonForm > 0 || $.unicornTimer > 0) {
                    $.damageTile($.tmp3, $.demonForm > 0);
                }
                safe($.current).kind = Kind.Player;
                if (_root.keys > 0 || _root.coins > 0) {
                    $.pushedTile = $.tmp3;
                }
                if ($.tileValues?.[$.tmp3] == 4 && _root.keys > 0) {
                    if (!eq($.tmp3, $.lockTile)) {
                        $.lockTile = $.tmp3;
                        $.unlockProgress = 0;
                    } else if ($.unlockProgress++ > 2.8 && !$.player?.isFlying) {
                        _root.playSound("Unlock00.wav", 100);
                        _root.keys--;
                        safe($.tileValues)[$.tmp3] = 1.01;
                        $.damageTile($.tmp3);
                        _root.playSound("metal_blockbreak" + random(2) + ".wav", 100);
                    }
                }
                if ($.tileValues?.[$.tmp3] == 3 && $.itemCounts?.[Item.TheLadder]) {
                    if (!eq($.ladderTile, $.getTileAt($.player?.positionX, $.player?.positionY))) {
                        if (Math.abs($.current?.velocityX) < Math.abs($.current?.velocityY)) {
                            if (!eq($.tmp3, $.lastLadderTile)) {
                                if ($.current?.velocityY < 0) {
                                    safe($.ladderClip)._rotation = 0;
                                } else {
                                    safe($.ladderClip)._rotation = 180;
                                }
                            }
                            if ($.tileValues?.[$.tmp3 + $.gridColumns] == 3 || $.tileValues?.[$.tmp3 - $.gridColumns] == 3) {
                                $.tmp3 = 0;
                            }
                        } else {
                            if (!eq($.tmp3, $.lastLadderTile)) {
                                if ($.current?.velocityX > 0) {
                                    safe($.ladderClip)._rotation = 90;
                                } else {
                                    safe($.ladderClip)._rotation = -90;
                                }
                            }
                            if ($.tileValues?.[$.tmp3 + 1] == 3 || $.tileValues?.[$.tmp3 - 1] == 3) {
                                $.tmp3 = 0;
                            }
                        }
                        if ($.tmp3 > 0) {
                            $.ladderTile = $.tmp3;
                            $.lastLadderTile = $.ladderTile;
                            $.getTilePosition($.ladderTile);
                            safe($.ladderClip)._x = $.vectorX;
                            safe($.ladderClip)._y = $.vectorY;
                            safe($.ladderClip)._visible = true;
                        }
                    }
                }
            }
            if ($.ladderTile != undefined) {
                $.getTilePosition($.ladderTile);
                if (!$.getDistanceWithin($.vectorX, $.vectorY, $.player?.positionX, $.player?.positionY, 100)) {
                    $.ladderTile = undefined;
                    safe($.ladderClip)._x = -10000;
                    safe($.ladderClip)._visible = false;
                } else {
                    $.getTilePosition($.ladderTile);
                    safe($.ladderClip)._x = $.vectorX;
                    safe($.ladderClip)._y = $.vectorY;
                    safe($.ladderClip)._visible = true;
                }
            }
        };
        /**
         * Random choice in an if-else chain: the first call gets the number of options, the following calls none, each returns true with
         * 1 / (options that are left).
         */
        $.rollNextOption = function rollNextOption(optionCount: number): boolean {
            if (optionCount) {
                // BUG OF THE ORIGINAL: The number is lowered by one here and once more below. Effect: The last option of such a chain never
                // comes, the others share its chance. There is only one chain, the colours in which Isaac flashes while he is invincible:
                // the violet one is missing.
                $.optionsLeft = settings.fixBugs ? optionCount : optionCount - 1;
            }
            $.optionsLeft--;
            return random($.optionsLeft + 1) == 0;
        };
        /**
         * Finds the name of a tarot or playing card (numbers 7 to 28 and 70 to 74). Shows it as the big text or, with the second
         * parameter, only returns it.
         */
        $.showCardName = function showCardName(card: Card, returnsName: boolean): string | undefined {
            let cardName: any = ["X Wheel of fortune", "XV The Devil", "XIII Death", "XI Strength", "0 The Fool", "I The Magician", "IX The hermit", "XVIII The Moon", "XII The hanged Man", "XX Judgement", "VII The Chariot", "VI The Lovers", "XXI The World", "VIII Justice", "XVI Temperance", "IV The Emperor", "XVI The Tower", "V The Hierophant", "II The High Priestess", "III The Empress", "XIX The Sun", "XVII The Stars"];
            cardName = cardName?.[card - 7];
            if (!returnsName) {
                $.showTitle(cardName);
            } else {
                return cardName;
            }
        };
        /** Plays the sound of a good pill. */
        $.playPowerupSound = function playPowerupSound(): void {
            _root.playSound("Powerup_spewer.wav", 100);
        };
        /**
         * Creates a gas cloud (kind 4.5) at Isaac and hurts and poisons all enemies closer than 85 plus their radius. Also turns off
         * showing the used item. The local is first the cloud, then each thing.
         */
        $.releasePoisonGas = function releasePoisonGas(): void {
            $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.Bomb);
            safe($.other).isEnding = true;
            safe($.other)._xscale = safe($.other)._yscale = 70;
            $.other?.sprite?.gotoAndStop?.(5);
            (safe($.other) as Thing).kind = Kind.GasCloud;
            safe($.other).keepsFrameOnDeath = true;
            $.showsUsedItem = false;
            for ($.j of keys($.things)) {
                $.other = $.things?.[$.j];
                $.reach = 85 + $.radii?.[Math.round($.other?.kind)];
                $.distance = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.other?.positionX, $.other?.positionY, $.reach);
                if ($.distance < $.reach && !$.other?.isEnding && $.other?.kind > 9 && $.other?.isTangible && !$.other?.isProjectile) {
                    safe($.other).poisonTimer = 200;
                    safe($.other).poisonDamage = 3.5;
                    $.hurtThing($.other, 5);
                }
            }
            _root.playSound("fart.mp");
        };
        /**
         * If the pony waits for a direction, takes the one in vectorX/vectorY, keeps only one axis of it and starts the charge. The
         * shooting keys have the opposite sign to the walking keys, for them the parameter turns the direction around.
         */
        $.startPonyCharge = function startPonyCharge(isReversed: boolean): void {
            if ($.ponyChargeTimer == 100 || eq($.ponyStartFrame, $.roomFrame)) {
                if (isReversed) {
                    $.vectorX = -$.vectorX;
                    $.vectorY = -$.vectorY;
                }
                if ($.vectorX != 0 || $.vectorY != 0) {
                    $.ponyDirectionX = $.vectorX;
                    $.ponyDirectionY = $.vectorY;
                    if ($.vectorX != 0 && $.vectorY != 0) {
                        if (Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY)) {
                            $.ponyDirectionY = 0;
                        } else {
                            $.ponyDirectionX = 0;
                        }
                    }
                    $.ponyChargeTimer = 99;
                    $.ponyStartFrame = $.roomFrame;
                }
                if (isReversed) {
                    $.vectorX = -$.vectorX;
                    $.vectorY = -$.vectorY;
                }
            }
        };
        /**
         * Finds the effect of the pill Isaac holds; if its colour has none yet, picks a random one that no other colour has and
         * remembers it for the run. Leaves the number of the effect in tmp1 and in tmp2 whether it is the good version (stored as a
         * fraction of 0.2, always good with Lucky Foot or PHD).
         */
        $.choosePillEffect = function choosePillEffect(): void {
            $.tmp10 = !$.itemCounts?.[Item.LuckyFoot] && !$.itemCounts?.[Item.PHD];
            $.tmp1 = _root.pillEffects?.[_root.heldPillOrCard];
            while ($.tmp1 == undefined) {
                if ($.tmp1 == undefined || $.tmp1 == 3 && $.itemCounts?.[Item.PHD] || $.tmp1 == 6 && (!$.tmp10 || $.player?.hp < 1)) {
                    if (($.player?.hp < $.player?.maxHp || _root.character == Character.BlueBaby && _root.soulHearts < 3) && random(5) == 0) {
                        $.tmp1 = 1;
                    } else if (random(10) == 0) {
                        $.tmp1 = 12;
                    } else if (random(13) == 0 && !$.itemCounts?.[Item.PHD]) {
                        $.tmp1 = 2;
                    } else if (random(8) == 0 && !$.itemCounts?.[Item.PHD]) {
                        $.tmp1 = 3;
                    } else if (random(8) == 0) {
                        $.tmp1 = 4;
                    } else if (random(20) == 0) {
                        $.tmp1 = 5;
                    } else if (random(8) == 0 && $.player?.hp + _root.soulHearts > 1 && $.tmp10) {
                        $.tmp1 = 6;
                    } else if (random(6) == 0) {
                        $.tmp1 = 7 + random(2) * 0.2;
                    } else if (random(5) == 0 && (_root.bombs > 0 || _root.keys > 0)) {
                        $.tmp1 = 8;
                    } else if (either(random(4) == 0, random(3) == 0 && $.itemCounts?.[Item.PHD])) {
                        $.tmp1 = 9 + random(2) * 0.2;
                    } else if (random(3) == 0) {
                        $.tmp1 = 10 + random(2) * 0.2;
                    } else if (random(2) == 0 || $.itemCounts?.[Item.PHD]) {
                        $.tmp1 = 11 + random(2) * 0.2;
                    } else {
                        $.tmp1 = 13;
                    }
                    for ($.j of keys(_root.pillEffects)) {
                        if (eq($.tmp1, _root.pillEffects?.[$.j])) {
                            $.tmp1 = undefined;
                        }
                    }
                    safe(_root.pillEffects)[_root.heldPillOrCard] = $.tmp1;
                }
            }
            $.tmp1 = Math.round(_root.pillEffects?.[_root.heldPillOrCard]);
            if (!eq($.tmp1, _root.pillEffects?.[_root.heldPillOrCard])) {
                $.tmp2 = true;
            } else {
                $.tmp2 = false;
            }
            if (!$.tmp10) {
                $.tmp2 = true;
            }
        };
        /**
         * One frame of Isaac: pickups he loses or attracts, effects of fear, slowness and freezing on the others, spikes and creep,
         * leaving through doors, bombs, cards and pills, the active item, looks of head and body, shooting with all special weapons,
         * speed and walking. Ends the room (jumps to the frame reset) when he goes through a door.
         */
        $.updatePlayer = function updatePlayer(): void {
            $.current = $.player;
            $.tmp1 = $.tileValues?.[$.getTileAt($.current?.positionX, $.current?.positionY)];
            if ($.tmp1 < 1) {
                $.chaseTargetX = $.current?.positionX;
                $.chaseTargetY = $.current?.positionY;
            }
            if ($.roomFrame < 10 && ($.player?.hp < 1 && _root.character != Character.BlueBaby || _root.soulHearts < 1 && _root.character == Character.BlueBaby)) {
                if (_root.character == Character.Eve) {
                    $.drawStain($.current?.positionX, $.current?.positionY, random(10) + 1, 0.3 + Math.random() * 0.5);
                } else {
                    $.drawStain($.current?.positionX, $.current?.positionY, random(10) + 20, 0.3 + Math.random() * 0.5);
                }
            }
            if ($.pickupToDrop) {
                $.pickupToDrop = false;
                if (_root.coins > 0) {
                    _root.coins--;
                    $.tmp3 = Math.min(_root.coins, random(3) + 1);
                    for ($.j = 0; $.j < $.tmp3; $.j++) {
                        _root.coins--;
                        $.tmp4 = random(5) + 2;
                        const arg1 = $.getRandomVectorPart($.tmp4);
                        const arg2 = $.getRandomVectorPart($.tmp4);
                        $.other = $.createThing($.player?.positionX, $.player?.positionY, 0, arg2, arg1, 0, Kind.CoinPickup);
                        safe($.other).subtype = 1;
                    }
                }
            }
            if ($.missileTimer-- > 0) {
                $.missileTarget?.sprite?.gotoAndStop?.(Math.max(1, Math.round(100 - $.missileTimer)));
                if ($.missileTimer == 2) {
                    $.pendingExplosions?.push?.([$.missileTarget?.positionX, $.missileTarget?.positionY, 4]);
                    safe($.missileTarget).isFinished = true;
                }
            }
            $.other = $.player;
            if ($.itemCounts?.[Item.Magneto]) {
                for ($.k of keys($.things)) {
                    $.current = $.things?.[$.k];
                    $.reach = 270;
                    if ($.current?.kind == Kind.Pickup) {
                        if (!$.current?.isEmpty && !($.current?.sprite?._currentframe > 4) && $.current?.isTangible && ($.current?.sprite?._currentframe != 1 || $.current?.subtype == 3 || $.player?.hp < $.player?.maxHp)) {
                            if ($.getDistanceWithin($.other?.positionX, $.other?.positionY, $.current?.positionX, $.current?.positionY, $.reach)) {
                                $.distance = 0.5 / $.distance;
                                safe($.current).velocityX += $.vectorX * $.distance;
                                safe($.current).velocityY += $.vectorY * $.distance;
                                safe($.current).velocityX *= 0.8;
                                safe($.current).velocityY *= 0.8;
                                safe($.current).ignoresWalls = true;
                            }
                        } else {
                            safe($.current).ignoresWalls = false;
                        }
                    }
                }
            }
            if ($.fearTimer > 0) {
                for ($.k of keys($.things)) {
                    $.current = $.things?.[$.k];
                    $.reach = 270;
                    if ($.current?.kind > 9 && (!$.current?.hasFlyMovement || $.current?.kind == Kind.AttackFly)) {
                        safe($.current).positionX = Math.min(580, Math.max(60, $.current?.positionX));
                        safe($.current).positionY = Math.min(410, Math.max(170, $.current?.positionY));
                        if ($.getDistanceWithin($.other?.positionX, $.other?.positionY, $.current?.positionX, $.current?.positionY, $.reach)) {
                            $.distance = ($.reach - $.distance) / $.distance * 0.007;
                            safe($.current).velocityX -= $.vectorX * $.distance;
                            safe($.current).velocityY -= $.vectorY * $.distance;
                            safe($.current).velocityX *= 0.85;
                            safe($.current).velocityY *= 0.85;
                            if ($.current?.canFlip) {
                                $.faceSideways($.current?.velocityX);
                            }
                            if ($.current?.usesWalkFrames) {
                                $.showWalking();
                            }
                        }
                    }
                }
            } else if ($.enemySlowTimer > 0 || $.playerSlowTimer > 0) {
                for ($.k of keys($.things)) {
                    $.current = $.things?.[$.k];
                    if ($.current?.isTimeAffected) {
                        $.setTint($.current, 1, 1, 1.3, 40, 40, 40);
                    }
                }
            } else if ($.freezeTimer > 0) {
                for ($.k of keys($.things)) {
                    $.current = $.things?.[$.k];
                    if ($.current?.isTimeAffected) {
                        safe($.current).freezeTimer = $.freezeTimer + 1;
                        $.setTint($.current, 0.22, 0.22, 0.22, 40, 40, 40);
                    }
                }
            } else if ($.freezeTimer == 0 || $.enemySlowTimer == 0 || $.playerSlowTimer == 0) {
                for ($.k of keys($.things)) {
                    $.current = $.things?.[$.k];
                    if ($.current?.isTimeAffected) {
                        safe($.current).isTimeAffected = undefined;
                        $.updateTint($.current);
                    }
                }
            }
            $.current = $.player;
            $.current = $.player;
            $.current = $.player;
            if ($.current?.isEnding) {
                $.isRunning = false;
                safe($.current).velocityX *= 0.8;
                safe($.current).velocityY *= 0.8;
                $.updatePlayerTint?.();
            } else {
                if ($.checkHazards($.player)) {
                    if (!$.hazardKind) {
                        $.hurtPlayer(0.5, 6);
                    } else if ($.hazardKind == 2) {
                        $.hurtPlayer(1, 5);
                    } else {
                        $.hurtPlayer(1, 7);
                    }
                }
                $.tmp1 = $.invulnerableUntil - $.roomFrame;
                if ($.tmp1 > 6 || $.unicornTimer > 0 && (!$.isGamekidActive || $.unicornTimer < 30)) {
                    if ($.tmp1 % 3 == 0 || $.unicornTimer > 0) {
                        if ($.tmp1 % 2 == 0) {
                            $.updatePlayerTint?.(true);
                        } else {
                            $.updatePlayerTint?.();
                        }
                    }
                } else {
                    $.updatePlayerTint?.();
                }
                for ($.index of keys($.doors)) {
                    $.current = $.doors?.[$.index];
                    if ($.current?._visible && $.player?._visible && !($.machineBusyUntil > $.roomFrame) && !($.ponyGraceTimer > 0 && $.lastEnemyCount > 0)) {
                        $.aux1 = $.getDistanceWithin($.current?.positionX, $.current?.positionY, $.player?.positionX, $.player?.positionY, 35);
                        if ($.aux1 < 25 && $.current?.nod && $.roomFrame > 30) {
                            if ($.enemyCount != 0) {
                                safe(_root.visitedRooms)[_root.currentRoom] = false;
                            }
                            _root.exitDoor = $.index;
                            if ($.index == 0 || $.index == 2) {
                                _root.playerStartX = 610 - $.current?._x * 0.9;
                                _root.playerEntryY = 280;
                            } else {
                                _root.playerStartX = 320;
                                _root.playerEntryY = 530 - $.current?._y * 0.9;
                            }
                            $.hidePlayerThings();
                            _root.oldRoomBitmap?.fillRect?.(_root.oldRoomBitmap?.rectangle, 0);
                            _root.oldRoomBitmap?.draw?.(this);
                            safe(_root.oldRoomClip)._x = 0;
                            safe(_root.oldRoomClip)._y = 0;
                            safe(_root.oldRoomClip)._visible = true;
                            $.leaveRoom();
                            _root.currentRoom = $.current?.targetRoom;
                            _root.gotoAndStop("reset");
                            if (gone($)) return;
                        }
                        if (!$.aux1) {
                            safe($.current).nod = true;
                        }
                    }
                }
                $.current = $.player;
                if (_root.heldThrowable) {
                    if ($.current?.sprite?._currentframe == 11) {
                        if ($.current?.sprite?.sprite?.sprite?._currentframe > 9) {
                            $.current?.sprite?.sprite?.sprite?.gotoAndStop?.(10);
                        }
                    } else {
                        $.current?.sprite?.gotoAndStop?.(11);
                        safe($.current).item = Item.BobsRottenHead;
                    }
                }
                if (!($.current?.sprite?._currentframe < 3)) {
                    if (!_root.heldThrowable) {
                        safe($.current).fire = 5;
                    }
                    safe($.current).velocityX *= 0.8;
                    safe($.current).velocityY *= 0.8;
                } else {
                    if (either(either(Key.isDown(17), Key.isDown(16)), Key.isDown(69))) {
                        $.placeBomb?.();
                    }
                    $.pillBombsLeft -= 0.024;
                    if ($.pillBombsLeft > 0 && $.isNextBombReady) {
                        $.pillBombsLeft--;
                        $.lastBombFrame = 0;
                        $.placeBomb?.(2);
                        $.isNextBombReady = false;
                    }
                    if (either(Key.isDown(81) && !_root.saveFile?.data?.frog, Key.isDown(65) && _root.saveFile?.data?.frog) && $.roomFrame > 30 && _root.heldPillOrCard != undefined) {
                        _root.hud?.pillLabel?.gotoAndStop?.(3);
                        $.player?.sprite?.gotoAndStop?.(11);
                        safe($.player).item = Item.PillsHere;
                        $.player?.sprite?.sprite?.sprite?.item?.sprite?.gotoAndStop?.($.player?.item);
                        $.player?.sprite?.sprite?.sprite?.item?.sprite?.p?.gotoAndStop?.(_root.heldPillOrCard);
                        if (!(_root.heldPillOrCard < 7)) {
                            $.showCardName(_root.heldPillOrCard);
                            switch (_root.heldPillOrCard) {
                                case Card.TheStars:
                                    $.startTeleport();
                                    $.teleportTarget = _root.treasureRoom;
                                    _root.treasureUnlocked = true;
                                    break;
                                case Card.TheSun:
                                    _root.itemOverlay?.gotoAndStop?.(15);
                                    safe($.player).hp = 1000;
                                    safe($.itemCounts)[Item.TheCompass] = safe($.itemCounts)[Item.TreasureMap] = true as unknown as number;
                                    _root.isFloorRevealed = true;
                                    $.drawMinimap();
                                    for ($.index of keys($.things)) {
                                        $.other = $.things?.[$.index];
                                        $.hurtThing($.other, 100);
                                    }
                                    break;
                                case Card.TheEmpress:
                                    $.becomeBabylon();
                                    safe($.itemCounts)[Item.WhoreOfBabylon] = 1.5;
                                    break;
                                case Card.TheHighPriestess:
                                    $.tmp1 = 0;
                                    $.tmp2 = 4;
                                    for ($.j of keys($.things)) {
                                        $.other = $.things?.[$.j];
                                        if ($.other?.kind > 9 && $.other?.kind != Kind.Mom || eq($.other, $.player)) {
                                            if ($.other?.hp > $.tmp2 && $.other?.satanPhase != 1 && $.other?.satanPhase != 2) {
                                                $.tmp2 = $.other?.hp;
                                                $.tmp1 = $.j;
                                            }
                                        }
                                    }
                                    $.third = $.things?.[$.tmp1];
                                    $.other = $.createThing($.third?.positionX, $.third?.positionY, 0, 0, 0, 0, Kind.Mom);
                                    safe($.other).weapon = true;
                                    safe($.other).ignoresWalls = true;
                                    $.other?.sprite?.gotoAndStop?.(20);
                                    safe($.other).linked = $.third;
                                    safe($.other).isTangible = false;
                                    safe($.other).frame = -100;
                                    break;
                                case Card.Justice:
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.HeartPickup);
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.CoinPickup);
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.KeyPickup);
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.BombPickup);
                                    break;
                                case Card.TheWorld:
                                    safe($.itemCounts)[Item.TheCompass] = safe($.itemCounts)[Item.TreasureMap] = true as unknown as number;
                                    _root.isFloorRevealed = true;
                                    $.drawMinimap();
                                    break;
                                case Card.TheLovers:
                                    $.tmp1 = 40;
                                    $.other = $.spawnAtFreeSpot($.player?.positionX + $.tmp1, $.player?.positionY, 0, Kind.HeartPickup);
                                    $.third = $.spawnAtFreeSpot($.player?.positionX - $.tmp1, $.player?.positionY, 0, Kind.HeartPickup);
                                    safe($.other).subtype = 1;
                                    safe($.third).subtype = 1;
                                    break;
                                case Card.TheHierophant:
                                    $.tmp1 = 40;
                                    $.other = $.spawnAtFreeSpot($.player?.positionX + $.tmp1, $.player?.positionY, 0, Kind.HeartPickup);
                                    $.third = $.spawnAtFreeSpot($.player?.positionX - $.tmp1, $.player?.positionY, 0, Kind.HeartPickup);
                                    safe($.other).subtype = 3;
                                    safe($.third).subtype = 3;
                                    break;
                                case Card.TheChariot:
                                    safe($.player).item = Item.MyLittleUnicorn;
                                    $.unicornTimer = 180;
                                    _root.jingle = _root.playSound("isaacunicorn.mp", 100);
                                    break;
                                case Card.TheTower:
                                    $.bombRainTimer = 30;
                                    break;
                                case Card.Temperance:
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.BloodBank);
                                    _root.playSound("summonsound.wav", 120);
                                    break;
                                case Card.TheEmperor:
                                    $.startTeleport();
                                    $.teleportTarget = _root.bossRoom;
                                    break;
                                case Card.Judgement:
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.Beggar);
                                    _root.playSound("summonsound.wav", 120);
                                    break;
                                case Card.WheelOfFortune:
                                    $.spawnAtFreeSpot($.player?.positionX, $.player?.positionY, 45, Kind.MachineOrBeggar);
                                    _root.playSound("summonsound.wav", 120);
                                    break;
                                case Card.TheDevil:
                                    $.hasDevilPower = true;
                                    _root.itemOverlay?.gotoAndStop?.(2);
                                    _root.playSound("Devil_Card.mp", 100);
                                    break;
                                case Card.Death:
                                    _root.itemOverlay?.gotoAndStop?.(11);
                                    _root.playSound("Death_Card.mp", 100);
                                    for ($.index of keys($.things)) {
                                        $.other = $.things?.[$.index];
                                        $.hurtThing($.other, 60);
                                    }
                                    safe(_root.saveFile?.data).dde++;
                                    if (_root.saveFile?.data?.dde > 4) {
                                        safe(_root.unlocks)[Unlock.Necronomicon] = true;
                                    }
                                    break;
                                case Card.Strength:
                                    safe($.player).hp++;
                                    safe($.itemCounts)[Item.MagicMushroom]++;
                                    break;
                                case Card.TheFool:
                                    $.startTeleport();
                                    $.teleportTarget = 35;
                                    break;
                                case Card.TheMagician:
                                    safe($.itemCounts)[Item.SpoonBender]++;
                                    break;
                                case Card.TheHermit:
                                    $.startTeleport();
                                    $.teleportTarget = _root.shopRoom;
                                    _root.shopUnlocked = true;
                                    break;
                                case Card.TheMoon:
                                    $.startTeleport();
                                    $.teleportTarget = _root.secretRoom;
                                    break;
                                case Card.TheHangedMan:
                                    safe($.itemCounts)[Item.Transcendence]++;
                            }
                        } else {
                            $.choosePillEffect?.();
                            switch (Math.round($.tmp1)) {
                                case 6:
                                    if ($.player?.hp + _root.soulHearts > 1) {
                                        $.invulnerableUntil = 0;
                                        $.hurtPlayer(1, 201);
                                        $.showSubtitle("Bad Trip!");
                                        break;
                                    }
                                case 1:
                                    if (_root.character == Character.BlueBaby) {
                                        if (_root.soulHearts < 3) {
                                            _root.soulHearts = 3;
                                        }
                                    } else {
                                        safe($.player).hp = $.player?.maxHp;
                                    }
                                    $.showSubtitle("Full Health");
                                    $.playPowerupSound();
                                    $.showThumb();
                                    break;
                                case 2:
                                    _root.headLook = 16;
                                    $.showTitle("I found Pills");
                                    $.showSubtitle("And ate them!");
                                    _root.playSound("derp.mp");
                                    break;
                                case 3:
                                    $.pillBombsLeft = 5.5;
                                    $.showSubtitle("Oh no!");
                                    $.showThumb(true);
                                    _root.playSound("fart.mp");
                                    break;
                                case 4:
                                    _root.soulHearts += 2;
                                    $.showSubtitle("Balls of Steel");
                                    $.playPowerupSound();
                                    $.showThumb();
                                    break;
                                case 5:
                                    safe(_root.itemCounts)[Item.HaloOfFlies] += 0.5;
                                    safe($.itemCounts)[Item.HaloOfFlies] = _root.itemCounts?.[Item.HaloOfFlies];
                                    $.showSubtitle("Pretty Fly");
                                    $.playPowerupSound();
                                    $.showThumb();
                                    break;
                                case 7:
                                    if (_root.character != Character.BlueBaby) {
                                        $.tmp13 = $.player?.maxHp;
                                    } else {
                                        $.tmp13 = _root.soulHearts;
                                    }
                                    if (!($.tmp13 > 1) || $.tmp2) {
                                        $.showSubtitle("Health Up");
                                        if (_root.character == Character.BlueBaby) {
                                            _root.soulHearts++;
                                        } else {
                                            safe(_root.itemCounts)[Item.LessThanThree]++;
                                        }
                                        $.dyePlayer(100, 50, 50);
                                        $.playPowerupSound();
                                        $.showThumb();
                                    } else {
                                        if (_root.character == Character.BlueBaby) {
                                            _root.soulHearts--;
                                        } else {
                                            safe(_root.itemCounts)[Item.LessThanThree]--;
                                        }
                                        $.showSubtitle("Health Down");
                                        $.showThumb(true);
                                    }
                                    safe($.itemCounts)[Item.LessThanThree] = _root.itemCounts?.[Item.LessThanThree];
                                    break;
                                case 8:
                                    $.tmp1 = _root.bombs;
                                    _root.bombs = _root.keys;
                                    _root.keys = $.tmp1;
                                    $.showSubtitle("Bombs are Key");
                                    $.showThumb();
                                    break;
                                case 9:
                                    if ($.tmp2) {
                                        safe(_root.itemCounts)[Item.WireCoatHanger] += 0.5;
                                        $.showSubtitle("Tears Up");
                                        $.dyePlayer(80, 80, 100);
                                        $.playPowerupSound();
                                        $.showThumb();
                                    } else {
                                        safe(_root.itemCounts)[Item.WireCoatHanger] -= 0.4;
                                        $.showSubtitle("Tears Down");
                                        $.showThumb(true);
                                    }
                                    safe($.itemCounts)[Item.WireCoatHanger] = _root.itemCounts?.[Item.WireCoatHanger];
                                    break;
                                case 10:
                                    if ($.tmp2 || $.itemCounts?.[Item.NumberOne] && _root.floorNumber < 8) {
                                        safe(_root.itemCounts)[Item.MomsLipstick] += 0.5;
                                        $.showSubtitle("Range Up");
                                        $.dyePlayer(50, 100, 100);
                                        $.showThumb();
                                        $.playPowerupSound();
                                    } else {
                                        safe(_root.itemCounts)[Item.MomsLipstick] -= 0.4;
                                        $.showSubtitle("Range Down");
                                        $.showThumb(true);
                                    }
                                    safe($.itemCounts)[Item.MomsLipstick] = _root.itemCounts?.[Item.MomsLipstick];
                                    break;
                                case 11:
                                    if ($.tmp2) {
                                        safe(_root.itemCounts)[Item.WoodenSpoon]++;
                                        $.showSubtitle("Speed Up");
                                        $.dyePlayer(100, 100, 50);
                                        $.playPowerupSound();
                                        $.showThumb();
                                    } else {
                                        safe(_root.itemCounts)[Item.WoodenSpoon] -= 0.8;
                                        $.showSubtitle("Speed Down");
                                        $.showThumb(true);
                                    }
                                    safe($.itemCounts)[Item.WoodenSpoon] = _root.itemCounts?.[Item.WoodenSpoon];
                                    break;
                                case 12:
                                    $.releasePoisonGas();
                                    $.showSubtitle("Bad Gas");
                                    break;
                                default:
                                    $.tmp1 = random(15);
                                    if (_root.floorNumber != 9) {
                                        if ($.tmp1 == 0) {
                                            $.teleportTarget = 169;
                                        // BUG OF THE ORIGINAL: The condition `tmp1 == 0` is there twice, the branch with the first one has
                                        // already taken it. Effect: Telepills, in Eternal Edition Teleport! too, never lead to the devil or
                                        // angel room, only to the error room and the others. Not repaired: a way to a deal for one pill
                                        // would be too good, so the game is better as it is.
                                        } else if ($.tmp1 == 0 && _root.floorNumber != 1) {
                                            $.teleportTarget = 166;
                                        }
                                    }
                                    $.showSubtitle("TelePills");
                                    $.startTeleport();
                            }
                        }
                        safe($.player).pocketPicture = _root.heldPillOrCard;
                        _root.heldPillOrCard = undefined;
                    }
                    if (either(Key.isDown(32), Key.isDown(90) && !_root.saveFile?.data?.frog) && ($.roomFrame > 30 || _root.activeItem == ActiveItem.APony && !eq(_root.currentRoom, _root.bossRoom) && _root.currentRoom != RoomCell.Start) && $.player?._visible) {
                        if (!$.isSpaceHandled) {
                            $.isSpaceHandled = true;
                            if (_root.activeItem > 0 && !(_root.itemCharge < 1)) {
                                $.spendsCharge = true;
                                $.showsUsedItem = true;
                                $.isGamekidActive = false;
                                if (_root.activeItem == ActiveItem.DeadSeaScrolls) {
                                    $.tmp1 = [2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 16, 17, 18, 19, 25, 26, 37, 38, 43, 44, 45, 46, 53, 57, 62, 67];
                                    if ($.tmp1?.length > 0) {
                                        $.tmp1 = $.tmp1?.[random($.tmp1?.length)];
                                        _root.activeItem = $.tmp1;
                                        $.tmp1 += $.getActiveItemOffset($.tmp1);
                                        $.showSubtitle(_root.itemNames?.[$.tmp1]);
                                    }
                                    _root.itemOverlay?.gotoAndStop?.(14);
                                    $.isDeadSeaScrolls = true;
                                }
                                switch (_root.activeItem) {
                                    case ActiveItem.APony:
                                        $.showsUsedItem = false;
                                        $.ponyChargeTimer = 100;
                                        break;
                                    case ActiveItem.MonsterManuel:
                                        _root.playSound("satan grow.mp", 70);
                                        $.tmp1 = [8, 73, 10, 57, 67, 88, 95, 99, 100, 112, 113, 128];
                                        for ($.index of keys($.tmp1)) {
                                            if ($.itemCounts?.[$.tmp1?.[$.index]]) {
                                                $.tmp1?.splice?.($.index, 1);
                                            }
                                        }
                                        if ($.tmp1?.length > 0) {
                                            $.tmp1 = $.tmp1?.[random($.tmp1?.length)];
                                            safe($.itemCounts)[$.tmp1] = 1;
                                        }
                                        if ($.tmp1 == 73) {
                                            safe($.itemCounts)[$.tmp1] = random(2) + 2;
                                        }
                                        $.showSubtitle(_root.itemNames?.[$.tmp1]);
                                        _root.itemOverlay?.gotoAndStop?.(12);
                                        break;
                                    case ActiveItem.DeadSeaScrolls:
                                        break;
                                    case ActiveItem.ForgetMeNow:
                                        safe(_root.visitedRooms)[_root.currentRoom] = false;
                                        _root.revivedBy = 3;
                                        _root.activeItem = 0;
                                        _root.exitDoor = undefined;
                                        _root.playerStartX = 320;
                                        _root.playerEntryY = 400;
                                        _root.playGetUp = true;
                                        _root.floorNumber--;
                                        $.startNextFloor(false);
                                        if (gone($)) return;
                                        _root.gotoAndStop("reset");
                                        if (gone($)) return;
                                        break;
                                    case ActiveItem.RazorBlade:
                                        $.razorBonus += 2;
                                        if ($.player?.hp > 0.5 || !(_root.soulHearts > 0)) {
                                            $.tmp11 = _root.soulHearts;
                                            _root.soulHearts = 0;
                                            $.hurtPlayer(0.5, 202);
                                            _root.soulHearts = $.tmp11;
                                        } else {
                                            $.hurtPlayer(0.5, 202);
                                        }
                                        $.invulnerableUntil = 0;
                                        if ($.player?.hp > 0.5 || !(_root.soulHearts > 0)) {
                                            $.tmp11 = _root.soulHearts;
                                            _root.soulHearts = 0;
                                            $.hurtPlayer(0.5, 202);
                                            _root.soulHearts = $.tmp11;
                                        } else {
                                            $.hurtPlayer(0.5, 202);
                                        }
                                        $.showsUsedItem = false;
                                        break;
                                    case ActiveItem.TheBean:
                                        $.releasePoisonGas();
                                        break;
                                    case ActiveItem.ThePinkingShears:
                                        safe($.itemCounts)[Item.Transcendence]++;
                                        $.bodyFamiliarPending = true;
                                        _root.playSound("bloodbank spawn1.wav", 300);
                                        break;
                                    case ActiveItem.TheDice:
                                        for ($.k of keys($.things)) {
                                            $.other = $.things?.[$.k];
                                            if ($.other?.kind == Kind.Pickup && $.other?.item && !$.other?.isEmpty) {
                                                (safe($.other) as Thing).item = $.pickItem();
                                                if ($.other?.sprite?._currentframe == 10) {
                                                    $.other?.sprite?.sprite?.gotoAndPlay?.(1);
                                                }
                                            }
                                        }
                                        break;
                                    case ActiveItem.MomsBottleOfPills:
                                        $.takePocketItem(4);
                                        $.showsUsedItem = false;
                                        break;
                                    case ActiveItem.TheBookOfSin:
                                        $.tmp1 = [5.0101, 5.0103, 5.0401, 5.03, 5.07, 5.3, 5.02];
                                        $.tmp1 = $.tmp1?.[random($.tmp1?.length)];
                                        $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 40, $.tmp1);
                                        break;
                                    case ActiveItem.BookOfRevelations:
                                        if (_root.isHorsemanAvailable && !eq(_root.currentRoom, _root.bossRoom) && _root.floorNumber < 8 && _root.floorNumber != 6) {
                                            _root.isHorsemanFloor = true;
                                            _root.isHorsemanAvailable = false;
                                            $.tmp1 = Math.round(_root.floorNumber / 2);
                                            _root.bossNumber = $.tmp1 + 8;
                                            if (random(10) == 0 && !_root.hadHeadlessHorseman) {
                                                _root.hadHeadlessHorseman = true;
                                                $.tmp1 = 5;
                                                _root.bossNumber = Boss.HeadlessHorseman;
                                            }
                                            safe(_root.roomLayouts)[_root.bossRoom] = "h" + $.tmp1;
                                        }
                                        _root.soulHearts++;
                                        break;
                                    case ActiveItem.TheNail:
                                        $.demonForm = 200;
                                        _root.playSound("Monster_Yell_A_0.mp");
                                        _root.soulHearts++;
                                        break;
                                    case ActiveItem.WeNeedToGoDeeper:
                                        if (_root.floorNumber < 9) {
                                            $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, Kind.Trapdoor);
                                        } else {
                                            $.showsUsedItem = false;
                                            $.spendsCharge = false;
                                        }
                                        break;
                                    case ActiveItem.DeckOfCards:
                                        $.takePocketItem(3);
                                        $.showsUsedItem = false;
                                        break;
                                    case ActiveItem.TheGamekid:
                                        _root.jingle = _root.playSound("isaacunicorn.mp", 100);
                                        $.unicornTimer = 200;
                                        $.isGamekidActive = true;
                                        $.fearTimer = 180;
                                        for ($.j of keys($.things)) {
                                            $.other = $.things?.[$.j];
                                            safe($.other).tintEndFrame = $.roomFrame + 2;
                                        }
                                        break;
                                    case ActiveItem.MonstrosTooth:
                                        $.tmp1 = 0;
                                        $.tmp2 = 4;
                                        for ($.j of keys($.things)) {
                                            $.other = $.things?.[$.j];
                                            if ($.other?.kind > 9 && $.other?.kind != Kind.Monstro) {
                                                if ($.other?.hp > $.tmp2) {
                                                    if (!$.getDistanceWithin($.other?.positionX, $.other?.positionY, $.player?.positionX, $.player?.positionY, 40)) {
                                                        $.tmp2 = $.other?.hp;
                                                        $.tmp1 = $.j;
                                                    }
                                                }
                                            }
                                        }
                                        if ($.tmp1 > 0) {
                                            $.third = $.things?.[$.tmp1];
                                            $.other = $.createThing($.third?.positionX, $.third?.positionY, 0, 0, 0, 0, Kind.Monstro);
                                            safe($.other).weapon = true;
                                            safe($.other).ignoresWalls = true;
                                            $.other?.sprite?.gotoAndStop?.(3);
                                            safe($.other).linked = $.third;
                                            safe($.other).isTangible = false;
                                            safe($.other).frame = -100;
                                        } else {
                                            $.showsUsedItem = false;
                                            $.spendsCharge = false;
                                        }
                                        break;
                                    case ActiveItem.TheBible:
                                        if (_root.floorNumber == 9 && eq(_root.currentRoom, _root.bossRoom)) {
                                            _root.soulHearts = 0;
                                            $.hurtPlayer(1000, 200);
                                        } else if (($.momParts?.length > 3 || $.momsHeart != undefined) && !$.didBibleKillMom && (_root.floorNumber == 6 || _root.floorNumber == 8) && eq(_root.currentRoom, _root.bossRoom)) {
                                            $.didBibleKillMom = true;
                                            safe($.momsHeart).isEnding = true;
                                            for ($.j of keys($.momParts)) {
                                                safe($.momParts?.[$.j]).isEnding = true;
                                                safe($.momParts?.[$.j])._visible = false;
                                            }
                                            $.killMom();
                                            safe(_root.unlocks)[Unlock.Halo] = true;
                                        }
                                        $.isBibleActive = true;
                                        _root.itemOverlay?.gotoAndStop?.(8);
                                        _root.playSound("Book Page Turn 12.wav", 100);
                                        break;
                                    case ActiveItem.MyLittleUnicorn:
                                        $.unicornTimer = 180;
                                        _root.jingle = _root.playSound("isaacunicorn.mp", 100);
                                        break;
                                    case ActiveItem.BookOfShadows:
                                        $.shieldTimer = 300;
                                        break;
                                    case ActiveItem.LemonMishap:
                                        $.createThing($.current?.positionX, $.current?.positionY, 0, 0, 0, 0, Kind.Puddle);
                                        _root.playSound("BGascan_pour.wav", 100);
                                        break;
                                    case ActiveItem.TheBookOfBelial:
                                        $.hasDevilPower = true;
                                        _root.itemOverlay?.gotoAndStop?.(2);
                                        _root.playSound("Devil_Card.mp", 100);
                                        break;
                                    case ActiveItem.TheNecronomicon:
                                        _root.itemOverlay?.gotoAndStop?.(3);
                                        _root.playSound("Death_Card.mp", 100);
                                        for ($.index of keys($.things)) {
                                            $.other = $.things?.[$.index];
                                            $.hurtThing($.other, 40);
                                        }
                                        break;
                                    case ActiveItem.ThePoop:
                                        $.showsUsedItem = false;
                                        $.tmp1 = $.getTileAt($.current?.positionX, $.current?.positionY);
                                        $.getTilePosition($.tmp1);
                                        $.placeBlock("breakblock", $.tmp1);
                                        _root.playSound("fart.mp");
                                        $.ignoredTile = $.tmp1;
                                        break;
                                    case ActiveItem.PillsHere:
                                        $.spendsCharge = false;
                                        $.showsUsedItem = false;
                                        break;
                                    case ActiveItem.BobsRottenHead:
                                        _root.heldThrowable = true;
                                        break;
                                    case ActiveItem.DoctorsRemote:
                                        $.missileTimer = 100;
                                        $.missileTarget = $.createThing($.player?.positionX, $.player?.positionY, 0, 0, 0, 0, Kind.Crosshair);
                                        break;
                                    case ActiveItem.MomsBra:
                                        _root.itemOverlay?.gotoAndStop?.(4);
                                        $.freezeTimer = 220;
                                        $.isMomsBraActive = true;
                                        break;
                                    case ActiveItem.MomsPad:
                                        _root.itemOverlay?.gotoAndStop?.(5);
                                        $.fearTimer = 180;
                                        $.freezeTimer = 160;
                                        break;
                                    case ActiveItem.Kamikaze:
                                        $.showsUsedItem = false;
                                        if (!($.roomFrame - $.lastBombFrame < 30)) {
                                            $.invulnerableUntil = 0;
                                            $.lastBombFrame = $.roomFrame;
                                            $.spawnExplosion($.current?.positionX, $.current?.positionY);
                                        }
                                        break;
                                    case ActiveItem.MrBoom:
                                        $.showsUsedItem = false;
                                        $.placeBomb?.(true);
                                        break;
                                    case ActiveItem.TammysHead:
                                        for ($.index = 0; $.index < 10; $.index++) {
                                            $.other = $.createThing($.current?.positionX, $.current?.positionY, 0, Math.sin($.index / 5 * 3.141592653589793) * 10, Math.cos($.index / 5 * 3.141592653589793) * 10, 0, Kind.Tear);
                                            safe($.other?.sprite)._yscale = safe($.other?.sprite)._xscale = 135.5;
                                        }
                                        break;
                                    case ActiveItem.Teleport:
                                        $.showsUsedItem = false;
                                        $.startTeleport();
                                        break;
                                    case ActiveItem.YumHeart:
                                        safe($.player).hp++;
                                        _root.playSound("Vamp_Gulp.mp");
                                        break;
                                    case ActiveItem.ShoopDaWhoop:
                                        $.showsUsedItem = false;
                                        $.laserTimer = 1;
                                        break;
                                    case ActiveItem.AnarchistCookbook:
                                        _root.itemOverlay?.gotoAndStop?.(6);
                                        _root.playSound("Book Page Turn 12.wav", 100);
                                        $.bombRainTimer = 30;
                                        break;
                                    case ActiveItem.TheHourglass:
                                        _root.itemOverlay?.gotoAndStop?.(7);
                                        $.enemySlowTimer = 230;
                                }
                                if ($.showsUsedItem) {
                                    $.player?.sprite?.gotoAndStop?.(11);
                                    safe($.player).item = _root.activeItemId;
                                    $.player?.sprite?.sprite?.sprite?.item?.sprite?.gotoAndStop?.($.player?.item);
                                    $.player?.sprite?.sprite?.sprite?.item?.sprite?.p?.gotoAndStop?.($.player?.pocketPicture);
                                }
                                if ($.roomsToCharge?.[_root.activeItem] > 0 && $.spendsCharge) {
                                    if ($.itemCounts?.[Item.NineVolt]) {
                                        _root.itemCharge = 0.334;
                                    } else {
                                        _root.itemCharge = 0;
                                    }
                                    $.unusedChargeDelay = 10;
                                }
                                if ($.isDeadSeaScrolls) {
                                    $.isDeadSeaScrolls = false;
                                    _root.activeItem = ActiveItem.DeadSeaScrolls;
                                }
                            }
                        }
                    } else {
                        $.isSpaceHandled = false;
                    }
                }
                $.tmp1 = _root.bodyLook;
                if ($.demonForm > 0 || $.itemCounts?.[Item.WhoreOfBabylon]) {
                    $.skin = 7;
                } else {
                    $.skin = _root.playerSkin;
                }
                if ($.itemCounts?.[Item.Transcendence]) {
                    $.tmp1 = 3;
                    safe($.current).isFlying = true;
                }
                if ($.itemCounts?.[Item.LordOfThePit]) {
                    $.tmp1 = 9;
                    safe($.current).isFlying = true;
                }
                if ($.isBibleActive) {
                    $.tmp1 = 12;
                    safe($.current).isFlying = true;
                }
                if ($.skin == 7) {
                    if ($.current?.isFlying) {
                        $.tmp1 = 9;
                    } else {
                        $.tmp1 = 8;
                    }
                } else if ($.skin == 5) {
                    _root.headLook = 25;
                    _root.bodyLook = 13;
                }
                if (_root.activeItem == ActiveItem.Kamikaze && !$.itemCounts?.[Item.Transcendence]) {
                    $.tmp1 = 2;
                }
                if (_root.activeItem == ActiveItem.APony) {
                    $.tmp1 = 16;
                    safe($.current).isFlying = true;
                    if ($.skin == 7) {
                        $.tmp1 = 18;
                    } else if ($.skin == 5) {
                        $.tmp1 = 17;
                    }
                }
                $.current?.sprite?.body?.gotoAndStop?.($.tmp1);
                if ($.getVectorLength($.current?.velocityX, $.current?.velocityY) < 2) {
                    if (_root.activeItem != ActiveItem.APony || $.roomFrame < 3) {
                        $.current?.sprite?.body?.sprite?.gotoAndStop?.(1);
                    }
                } else {
                    $.tmp1 = Math.abs($.current?.velocityX) > Math.abs($.current?.velocityY);
                    if (_root.activeItem == ActiveItem.MomsPad) {
                        $.tmp1 = Math.abs($.current?.velocityX) * 0.5 > Math.abs($.current?.velocityY);
                    }
                    if ($.tmp1) {
                        $.current?.sprite?.body?.sprite?.gotoAndStop?.(3);
                        if ($.current?.velocityX * $.current?.sprite?.body?._xscale < -100) {
                            safe($.current?.sprite?.body)._xscale *= -1;
                        }
                    } else {
                        if (_root.activeItem == ActiveItem.APony) {
                            if ($.current?.velocityY > 0) {
                                $.current?.sprite?.body?.sprite?.gotoAndStop?.(1);
                            } else {
                                $.current?.sprite?.body?.sprite?.gotoAndStop?.(2);
                            }
                        } else {
                            $.current?.sprite?.body?.sprite?.gotoAndStop?.(2);
                        }
                        if (_root.activeItem == ActiveItem.APony) {
                            if ($.current?.velocityX * $.current?.sprite?.body?._xscale < -100) {
                                safe($.current?.sprite?.body)._xscale *= -1;
                            }
                        }
                    }
                }
                $.readDirectionKeys(true);
                $.startPonyCharge(true);
                if ($.vectorX == 0) {
                    $.idleShootXFrame = $.roomFrame;
                }
                if ($.vectorY == 0) {
                    $.idleShootYFrame = $.roomFrame;
                }
                if ($.isMouseDown) {
                    $.vectorX = $._xmouse - $.current?.positionX;
                    $.vectorY = $._ymouse - $.current?.positionY + 10;
                    if (Math.abs($.vectorX) < Math.abs($.vectorY)) {
                        $.vectorX = 0;
                    } else {
                        $.vectorY = 0;
                    }
                }
                if ($.itemCounts?.[Item.MomsKnife]) {
                    $.aimX = $.vectorX;
                    $.aimY = $.vectorY;
                }
                if ($.vectorX != 0 && $.vectorY != 0) {
                    if ($.idleShootYFrame > $.idleShootXFrame) {
                        $.vectorX = 0;
                    } else {
                        $.vectorY = 0;
                    }
                }
                if ($.isMovementBlocked && !_root.heldThrowable && !$.chargeStartFrame) {
                    $.vectorX = $.vectorY = 0;
                }
                if ($.missileTimer > 0) {
                    if (!$.isMouseDown) {
                        safe($.missileTarget).velocityX += $.vectorX * 4;
                        safe($.missileTarget).velocityY += $.vectorY * 4;
                    } else {
                        $.getDistanceWithin($.missileTarget?.positionX, $.missileTarget?.positionY, $._xmouse, $._ymouse, 10000);
                        $.distance = Math.min($.distance / 3, 4) / $.distance;
                        safe($.missileTarget).velocityX -= $.vectorX * $.distance;
                        safe($.missileTarget).velocityY -= $.vectorY * $.distance;
                    }
                    safe($.missileTarget).velocityX *= 0.8;
                    safe($.missileTarget).velocityY *= 0.8;
                    $.vectorX = $.vectorY = 0;
                }
                $.aux1 = $.facingDirection;
                if (!($.laserTimer > 1)) {
                    if ($.vectorX != 0 || $.vectorY != 0) {
                        if (!($.shootPoseTimer > 8) && (!$.itemCounts?.[Item.Brimstone] || !($.current?.fire > 0) || $.chargeStartFrame == undefined || _root.heldThrowable)) {
                            if (Math.abs($.vectorX) > Math.abs($.vectorY)) {
                                $.vectorY = 0;
                                if ($.vectorX > 0) {
                                    $.vectorX = 1;
                                    $.facingDirection = 2;
                                } else {
                                    $.facingDirection = 4;
                                    $.vectorX = -1;
                                }
                            } else {
                                $.vectorX = 0;
                                if ($.vectorY < 0) {
                                    $.facingDirection = 3;
                                    $.vectorY = -1;
                                } else {
                                    $.vectorY = 1;
                                    $.facingDirection = 1;
                                }
                            }
                        }
                        if ($.laserTimer == 1) {
                            safe($.current).aimX = $.vectorX;
                            safe($.current).aimY = $.vectorY;
                            $.vectorX = $.vectorY = 0;
                        }
                        $.laserTimer++;
                    }
                }
                if ($.itemCounts?.[Item.Technology] && $.shootPoseTimer > 8) {
                    $.facingDirection = $.aux1;
                }
                if ($.laserTimer > 1) {
                    $.current?.sprite?.gotoAndStop?.(1);
                    $.laserTimer++;
                    safe($.current).velocityX *= 0.9;
                    safe($.current).velocityY *= 0.9;
                    if ($.laserTimer > 21 && $.laserTimer < 32 && $.roomFrame % 3 != 0) {
                        $.fireLaser($.current);
                    }
                    if ($.laserTimer > 40) {
                        $.laserTimer = undefined;
                    }
                    $.vectorX = $.vectorY = 0;
                }
                if ($.itemCounts?.[Item.MomsKnife] && !_root.heldThrowable) {
                    if ($.knifeDistance == undefined) {
                        $.knifeDistance = 23;
                        $.knifeSpeed = 0;
                        safe($.momsKnife).savedX = $.current?.positionX;
                        safe($.momsKnife).savedY = $.current?.positionY;
                        safe($.momsKnife).velocityX = $.current?.velocityX;
                        safe($.momsKnife).velocityY = $.current?.velocityY;
                    }
                    if (_root.knifeCharge == undefined) {
                        _root.knifeCharge = 0;
                    }
                    if ($.itemCounts?.[Item.MomsKnife]) {
                        $.tmp1 = $.aimX;
                        $.tmp2 = $.aimY;
                        $.aimX = $.vectorX;
                        $.aimY = $.vectorY;
                        $.vectorX = $.tmp1;
                        $.vectorY = $.tmp2;
                    } else {
                        $.aimX = $.vectorX;
                        $.aimY = $.vectorY;
                    }
                    if ($.vectorX != 0 || $.vectorY != 0) {
                        $.tmp1 = $.getHalfAngle($.vectorX, $.vectorY) + 180;
                        _root.knifeAngle = $.tmp1;
                    } else {
                        $.tmp1 = _root.knifeAngle;
                    }
                    safe($.momsKnife).damage = $.getTearDamage() * (2 + Math.min(Math.max($.knifeSpeed, 0), 4));
                    $.knifeDistance += $.knifeSpeed;
                    $.knifeSpeed -= 1.4;
                    $.tmp1 -= $.momsKnife?.sprite?.j?._rotation;
                    $.tmp1 = $.clampMagnitude($.normalizeAngle($.tmp1), Math.max(0, 40 - $.knifeDistance));
                    safe($.momsKnife?.sprite?.j)._rotation += $.tmp1 * 0.7;
                    _root.knifeCharge *= 0.98;
                    if ($.knifeDistance < 23) {
                        $.knifeDistance = 23;
                        if (($.vectorX != 0 || $.vectorY != 0) && Math.abs($.tmp1) < 5) {
                            $.resetFireDelay($.current);
                            _root.knifeCharge += Math.max(0.2, Math.min(0.35, 0.2 / $.current?.fire * 10));
                        }
                        if (_root.knifeCharge > 0.35 && $.vectorX == 0 && $.vectorY == 0 && !$.isDirectionKeyDown) {
                            $.knifeSpeed = Math.min(20, Math.max(10, _root.tearRange * 0.51) * (0.3 + _root.knifeCharge * 0.2));
                            _root.knifeCharge = 0;
                        }
                        safe($.momsKnife).savedX = $.current?.positionX;
                        safe($.momsKnife).savedY = $.current?.positionY;
                        safe($.momsKnife).velocityX = $.current?.velocityX;
                        safe($.momsKnife).velocityY = $.current?.velocityY;
                    } else if ($.knifeSpeed < 0) {
                        safe($.momsKnife).savedX *= 0.5;
                        safe($.momsKnife).savedY *= 0.5;
                        safe($.momsKnife).savedX += $.current?.positionX * 0.5;
                        safe($.momsKnife).savedY += $.current?.positionY * 0.5;
                    } else {
                        safe($.momsKnife).savedX *= 0.8;
                        safe($.momsKnife).savedY *= 0.8;
                        safe($.momsKnife).savedX += $.current?.positionX * 0.2;
                        safe($.momsKnife).savedY += $.current?.positionY * 0.2;
                    }
                    $.tmp1 = $.momsKnife?.sprite?.j?._rotation / 180 * 3.141592653589793;
                    if ($.momsKnife?.sprite?.j?._rotation < -90 || $.momsKnife?.sprite?.j?._rotation > 90) {
                        safe($.momsKnife?.sprite?.j)._yscale = -100;
                    } else {
                        safe($.momsKnife?.sprite?.j)._yscale = 100;
                    }
                    if ($.roomFrame > 3) {
                        safe($.momsKnife).positionX = $.momsKnife?.savedX + Math.cos($.tmp1) * $.knifeDistance;
                        safe($.momsKnife).positionY = $.momsKnife?.savedY + Math.sin($.tmp1) * $.knifeDistance * 0.8 - Math.cos($.tmp1) * 3;
                        safe($.momsKnife).savedX += $.momsKnife?.velocityX;
                        safe($.momsKnife).savedY += $.momsKnife?.velocityY;
                        safe($.momsKnife).velocityX *= 0.8;
                        safe($.momsKnife).velocityY *= 0.8;
                    }
                    if ($.roomFrame % 3 == 0) {
                        safe($.momsKnife).alreadyHit = [];
                    }
                    $.vectorX = $.vectorY = 0;
                }
                if ($.itemCounts?.[Item.Brimstone] && $.current?.sprite?.sprite?.sprite?.sprite?._currentframe > 4) {
                    $.current?.sprite?.sprite?.sprite?.sprite?.j?.nextFrame?.();
                    if ($.current?.sprite?.sprite?.sprite?.sprite?.j?._currentframe == 4 || $.current?.sprite?.sprite?.sprite?.sprite?.j?._currentframe == 11) {
                        $.fireLaser($.current);
                        $.vectorX = $.vectorY = 0;
                    }
                }
                $.tmp1 = _root.weaponLook;
                $.tmp2 = _root.headLook;
                $.hidesHats = false;
                if ($.hasDevilPower) {
                    $.tmp1 = 8;
                    $.tmp2 = 8;
                }
                if ($.itemCounts?.[Item.SpoonBender] && !_root.itemCounts?.[Item.SpoonBender]) {
                    $.tmp1 = 4;
                    $.tmp2 = 4;
                }
                if ($.skin != 5 && $.itemCounts?.[Item.ChocolateMilk]) {
                    $.tmp2 = 17;
                }
                if ($.itemCounts?.[Item.WhoreOfBabylon]) {
                    $.tmp2 = 30;
                } else if ($.skin == 7) {
                    if ($.itemCounts?.[Item.ThePact]) {
                        $.tmp2 = 20;
                    } else {
                        $.tmp2 = 22;
                    }
                }
                if ($.razorBonus > 0) {
                    $.tmp2 = 29;
                }
                if ($.demonForm > 0) {
                    $.tmp2 = 21;
                    $.hidesHats = true;
                }
                if ($.itemCounts?.[Item.Technology]) {
                    if ($.skin == 5) {
                        $.tmp2 = 28;
                    } else if ($.skin == 7) {
                        $.tmp2 = 27;
                    } else {
                        $.tmp2 = 10;
                    }
                    $.tmp1 = 12;
                }
                if ($.itemCounts?.[Item.Brimstone]) {
                    $.tmp2 = 31;
                }
                if ($.laserTimer) {
                    $.tmp2 = 14;
                }
                if ($.unicornTimer > 0) {
                    if ($.isGamekidActive) {
                        $.tmp2 = 23;
                    } else {
                        $.tmp2 = 19;
                    }
                    $.hidesHats = true;
                }
                $.chargeFrame = 0;
                if ($.current?.sprite?._currentframe == 1 || _root.heldThrowable) {
                    if ($.current?.sprite?._currentframe == 1) {
                        $.current?.sprite?.sprite?.sprite?.gotoAndStop?.($.tmp2);
                        if ($.tmp2 == 17 || $.tmp2 == 31) {
                            $.tmp0 = Math.round(($.roomFrame - $.chargeStartFrame) / 8);
                            if (!($.shootPoseTimer > 8) && $.chargeStartFrame == undefined) {
                                $.tmp0 = 0;
                                if ($.tmp2 == 31) {
                                    $.current?.sprite?.sprite?.sprite?.gotoAndStop?.(33);
                                    $.facingDirection = 1;
                                } else {
                                    $.current?.sprite?.sprite?.sprite?.gotoAndStop?.(1);
                                }
                            } else {
                                $.chargeFrame = Math.max(1, Math.min(6, $.tmp0));
                            }
                        }
                        for ($.j = 0; $.j < 6; $.j++) {
                            $.other = $.current?.sprite?.sprite?.sprite?.["hat" + $.j as `hat${number}`];
                            $.tmp3 = _root.costumeSlots?.[$.j];
                            if (_root.activeItemId == 86 && $.j == 0) {
                                $.tmp3 = 18;
                            }
                            if ($.j == 4) {
                                if ($.itemCounts?.[Item.DeadBird]) {
                                    $.tmp3 = 38;
                                }
                                if ($.isMomsBraActive && $.freezeTimer > 0) {
                                    $.tmp3 = 28;
                                }
                            }
                            if ($.tmp3 > 0 && !$.hidesHats) {
                                $.other?.gotoAndStop?.($.tmp3);
                                $.other?.sprite?.stop?.();
                                $.other?.sprite?.gotoAndStop?.($.facingDirection);
                                if ($.j != 0) {
                                    safe($.other)._x = $.current?.sprite?.sprite?.sprite?.hat0?._x;
                                    safe($.other)._y = $.current?.sprite?.sprite?.sprite?.hat0?._y;
                                }
                            } else {
                                $.other?.gotoAndStop?.(1);
                            }
                        }
                    }
                    _root.hud?.weapon?.gotoAndStop?.($.tmp1);
                    if (Math.abs($.vectorX) < 0.5 && Math.abs($.vectorY) < 0.5 && !$.isDirectionKeyDown && ($.itemCounts?.[Item.ChocolateMilk] || $.itemCounts?.[Item.Brimstone]) && !_root.heldThrowable) {
                        if ($.chargeStartFrame > -1000 && Math.abs($.chargeDirectionX) + Math.abs($.chargeDirectionY) > 0) {
                            if ($.chargeFrame > 4.7 || $.itemCounts?.[Item.ChocolateMilk]) {
                                $.chargeReleased = true;
                                $.vectorX = $.chargeDirectionX;
                                $.vectorY = $.chargeDirectionY;
                            } else {
                                $.chargeDirectionX = $.chargeDirectionY = 0;
                                $.chargeStartFrame = undefined;
                                $.facingDirection = 1;
                            }
                        }
                    }
                    if ($.isGamekidActive) {
                        if ($.current?.sprite?.sprite?.sprite?.sprite?._xscale * $.current?.velocityX < -300) {
                            safe($.current?.sprite?.sprite?.sprite?.sprite)._xscale *= -1;
                            if ($.current?.sprite?.sprite?.sprite?.sprite?._xscale < 0) {
                                safe($.current?.sprite?.sprite?.sprite?.sprite)._x = 40.7;
                            } else {
                                safe($.current?.sprite?.sprite?.sprite?.sprite)._x = 0;
                            }
                        }
                    } else {
                        if ($.pacoo) {
                            $.pacoo = false;
                            safe($.current?.sprite?.sprite?.sprite?.sprite)._xscale = 100;
                            safe($.current?.sprite?.sprite?.sprite?.sprite)._x = $.headPictureX;
                        } else {
                            $.headPictureX = $.current?.sprite?.sprite?.sprite?.sprite?._x;
                        }
                        if (either(Math.abs($.vectorX) > 0.5, Math.abs($.vectorY) > 0.5) || $.itemCounts?.[Item.MomsKnife] && ($.aimX != 0 || $.aimY != 0)) {
                            $.firePlayerWeapon();
                        } else {
                            if ($.shootPoseTimer < 0 && !($.laserTimer > 1) && !$.itemCounts?.[Item.Brimstone]) {
                                $.facingDirection = 1;
                            }
                            if (!$.itemCounts?.[Item.Brimstone] || $.current?.fire < 4) {
                                $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.facingDirection);
                            }
                        }
                    }
                    if ($.current?.sprite?._currentframe == 1) {
                        if ($.laserTimer > 1) {
                            $.current?.sprite?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.laserTimer);
                        }
                        if ($.chargeFrame > 0) {
                            if ($.current?.sprite?.sprite?.sprite?.sprite?._currentframe < 5) {
                                $.current?.sprite?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.chargeFrame);
                            }
                        } else if (_root.headLook == 17) {
                            if ($.shootPoseTimer > 8) {
                                $.current?.sprite?.sprite?.sprite?.sprite?.gotoAndStop?.($.facingDirection + 4);
                            }
                        }
                        if ($.itemCounts?.[Item.Technology]) {
                            $.other = $.player?.sprite?.sprite?.sprite?.sprite?.beam;
                            if ($.itemCounts?.[Item.OuijaBoard]) {
                                $.setTint($.other, 1.5, 2, 2, 0, 0, 0);
                                safe($.other)._alpha = 50;
                            } else if ($.itemCounts?.[Item.TheCommonCold]) {
                                $.setTint($.other, 0.4, 0.97, 0.5, 0, 150, 0);
                            } else if ($.itemCounts?.[Item.TheParasite]) {
                                $.setTint($.other, 1, 0.4, 0.13, 30, 0, 0);
                            } else if ($.itemCounts?.[Item.SpiderBite]) {
                                $.setTint($.other, 3, 3, 3, 150, 150, 150);
                            } else if ($.itemCounts?.[Item.TheSmallRock]) {
                                $.setTint($.other, 0.4, 0.4, 0.4, 100, 100, 100);
                            } else if ($.itemCounts?.[Item.ChocolateMilk]) {
                                $.setTint($.other, 0.33, 0.18, 0.18, 66, 40, 40);
                            } else if ($.itemCounts?.[Item.NumberOne]) {
                                $.setTint($.other, 0.2, 1, 0, 255, 255, 0);
                            } else if ($.itemCounts?.[Item.SpoonBender]) {
                                $.setTint($.other, 0.4, 0.15, 0.38, 90, 0, 180);
                            }
                            if (Math.abs($.current?.aimX) > Math.abs($.current?.aimY)) {
                                $.tmp1 = $.laserLength / $.current?.sprite?.sprite?._xscale / $.current?._xscale * 10000 + ($.other?._x - 6) * $.current?.aimX - 13;
                            } else {
                                $.tmp1 = $.laserLength / $.current?.sprite?.sprite?._xscale / $.current?._xscale * 10000 + ($.other?._y + 20) * $.current?.aimY;
                            }
                            safe($.other)._yscale = $.tmp1;
                            safe($.other)._xscale = $.laserDamage * 30;
                            safe($.other)._x -= $.current?.positionX - $.laserOriginX;
                            safe($.other)._y -= $.current?.positionY - $.laserOriginY;
                            $.laserOriginX = $.current?.positionX;
                            $.laserOriginY = $.current?.positionY;
                        }
                    }
                }
                $.shootPoseTimer--;
                $.familiarPoseTimer--;
                safe($.current).fire--;
                safe($.current).familiarFireDelay--;
                $.readDirectionKeys(false);
                if ($.ponyChargeTimer > 0) {
                    if ($.ponyChargeTimer == 100) {
                        $.startPonyCharge();
                    } else {
                        $.ponyChargeTimer--;
                        $.vectorX = $.ponyDirectionX * 4.5;
                        $.vectorY = $.ponyDirectionY * 4.5;
                        safe($.current).velocityX *= 0.7;
                        safe($.current).velocityY *= 0.7;
                        if ($.ponyChargeTimer % 6 < 3) {
                            $.setTint($.player, 1.2, 1.2, 1.2, 55, 55, 55);
                        }
                    }
                    $.ponyGraceTimer = 10;
                } else if ($.ponyChargeTimer == undefined) {
                    $.ponyGraceTimer--;
                } else {
                    $.ponyChargeTimer = undefined;
                }
                $.tmp1 = 100 + ($.itemCounts?.[Item.MagicMushroom] - $.itemCounts?.[Item.MiniMush] + $.itemCounts?.[Item.WhoreOfBabylon]) * 25;
                if ($.demonForm > 0) {
                    $.tmp1 += 25;
                }
                safe($.current)._xscale = safe($.current)._yscale = $.tmp1;
                if ($.current?.sprite?._currentframe == 1) {
                    $.tmp1 = 100 + ($.itemCounts?.[Item.OddMushroomLarge] - $.itemCounts?.[Item.OddMushroomSmall]) * 20;
                    safe($.current?.sprite?.sprite)._xscale = safe($.current?.sprite?.sprite)._yscale = $.tmp1;
                }
                $.tmp10 = [0, -0.15, 0.3, 0, 0.1, 0.23];
                $.tmp1 = 1;
                _root.playerSpeed = 1 + Math.min(1, ($.itemCounts?.[Item.BloodBag] + $.itemCounts?.[Item.WoodenSpoon] + $.itemCounts?.[Item.TheBelt] + $.itemCounts?.[Item.MagicMushroom] + $.itemCounts?.[Item.MiniMush] + $.itemCounts?.[Item.TheHalo] + $.itemCounts?.[Item.WhoreOfBabylon] + $.itemCounts?.[Item.OddMushroomSmall]) * 0.3 + Math.min(1, $.itemCounts?.[Item.RoidRage]) * 0.6 - Math.min(1, $.itemCounts?.[Item.TheVirus] + $.itemCounts?.[Item.OddMushroomLarge]) * 0.1 + $.tmp10?.[_root.character] + $.itemCounts?.[Item.GrowthHormones] * 0.4 + $.itemCounts?.[Item.TheMark] * 0.2 + $.itemCounts?.[Item.LordOfThePit] * 0.3) - ($.itemCounts?.[Item.TheSmallRock] + $.itemCounts?.[Item.BucketOfLard]) * 0.2;
                if ($.unicornTimer > 0) {
                    _root.playerSpeed += 0.28;
                }
                if ($.demonForm > 0) {
                    _root.playerSpeed -= 0.18;
                }
                if (_root.activeItem == ActiveItem.APony) {
                    _root.playerSpeed = Math.max(1.5, _root.playerSpeed);
                }
                $.tmp1 = _root.playerSpeed;
                $.vectorX *= 0.75 + $.tmp1 * 0.25;
                $.vectorY *= 0.75 + $.tmp1 * 0.25;
                $.isMovementBlocked = !($.current?.sprite?._currentframe < 3) && $.current?.sprite?._currentframe < 9 || $.roomFrame < 20;
                if ($.isMovementBlocked) {
                    $.vectorX = $.vectorY = 0;
                }
                if ($.vectorX == 0) {
                    $.idleMoveXFrame = $.roomFrame;
                }
                if ($.vectorY == 0) {
                    $.idleMoveYFrame = $.roomFrame;
                }
                if ($.current?.isPushingObstacle) {
                    if ($.vectorX != 0 && $.vectorY != 0) {
                        if ($.idleMoveYFrame > $.idleMoveXFrame) {
                            $.vectorX = 0;
                        } else {
                            $.vectorY = 0;
                        }
                    }
                } else if ($.vectorX != 0 && $.vectorY != 0) {
                    $.vectorX /= 1.4142135623730951;
                    $.vectorY /= 1.4142135623730951;
                }
                safe($.current).isPushingObstacle = false;
                $.aux1 = 0;
                if ($.vectorX != 0 && $.vectorY == 0) {
                    $.aux1 = Math.abs($.current?.velocityY);
                    safe($.current).velocityY *= 0.5;
                } else if ($.vectorY != 0 && $.vectorX == 0) {
                    $.aux1 = Math.abs($.current?.velocityX);
                    safe($.current).velocityX *= 0.5;
                }
                $.aux1 *= 0.3;
                $.aux2 = $.vectorX * $.current?.velocityX + $.current?.velocityY * $.vectorY;
                $.aux1 = $.aux1 * 0.1 + Math.max(0, $.aux2 * 0.2);
                $.aux1 = 3 + $.aux1 / _root.playerSpeed;
                $.aux1 *= 0.8;
                safe($.current).velocityX -= $.vectorX * $.aux1;
                safe($.current).velocityY -= $.vectorY * $.aux1;
                safe($.current).velocityX *= 0.7 + _root.playerSpeed * 0.075;
                safe($.current).velocityY *= 0.7 + _root.playerSpeed * 0.075;
            }
            $.interactWithTileAhead();
        };
        /**
         * Tries random points around (x, y) until one is free, the radius grows by 5 with each try and starts again above 500. Snaps to
         * the middle of a tile and returns the spot in vectorX, vectorY; one try in 100 ignores the pickups nearby.
         */
        $.findFreeSpot = function findFreeSpot(x: number, y: number, radius: number): void {
            let spotY = -100;
            for (let spotX = -100; either($.blocksWalker(spotY, spotX), !($.tileValues?.[$.getTileAt(spotY, spotX)] < 0.6)); spotX = $.vectorY) {
                if (radius > 500) {
                    radius = 0;
                }
                radius += 5;
                spotY = x + $.getRandomVectorPart(radius);
                spotX = y + $.getRandomVectorPart();
                $.getTilePosition($.getTileAt(spotY, spotX));
                spotY = $.vectorX;
            }
        };
        /**
         * Looks for a free spot around (x, y), marks its tile as taken, creates a thing of this kind there and returns it. In the
         * challenge room enemies keep away from other things.
         */
        $.spawnAtFreeSpot = function spawnAtFreeSpot(x: number, y: number, radius: number, kind: number): Thing {
            $.findFreeSpot(x, y, radius);
            safe($.tileValues)[$.getTileAt($.vectorX, $.vectorY)] = 0.9;
            return $.createThing($.vectorX, $.vectorY, 0, 0, 0, 0, kind);
        };
        /**
         * Draws the room once into a bitmap that lies above everything while the game is paused. The scratch variable tmp1 is used as an
         * offset of the height, whatever is in it.
         */
        $.takePauseSnapshot = function takePauseSnapshot(): void {
            if ($.pauseSnapshot == undefined) {
                $.current = $.createEmptyMovieClip("bggg2", 35670000);
                $.pauseSnapshot = new flash.display.BitmapData($.roomBitmapWidth, $.roomBitmapHeight - $.tmp1, true, 0);
                $.current?.attachBitmap?.($.pauseSnapshot, 1);
                safe($.current)._yscale = safe($.current)._xscale = 100 / $.bitmapScale;
                $.drawMatrix = new flash.geom.Matrix();
                $.drawMatrix?.scale?.($.bitmapScale, $.bitmapScale);
                $.pauseSnapshot?.draw?.(this, $.drawMatrix);
            }
        };
        /**
         * Reads the arrow keys or WASD (Q and Z instead of A and W with the option for AZERTY) into vectorX, vectorY and notes if one of
         * them is down. The option for the left hand swaps the two sets, and the vector of the letters has the opposite sign.
         */
        $.readDirectionKeys = function readDirectionKeys(useArrows: boolean): void {
            $.vectorX = $.vectorY = $.distance = 0;
            $.isDirectionKeyDown = false;
            if (_root.saveFile?.data?.left) {
                useArrows = !useArrows;
            }
            if (!useArrows) {
                if (_root.saveFile?.data?.frog) {
                    if (Key.isDown(81)) {
                        $.isDirectionKeyDown = true;
                        $.vectorX++;
                    }
                    if (Key.isDown(90)) {
                        $.isDirectionKeyDown = true;
                        $.vectorY++;
                    }
                } else {
                    if (Key.isDown(65)) {
                        $.isDirectionKeyDown = true;
                        $.vectorX++;
                    }
                    if (Key.isDown(87)) {
                        $.isDirectionKeyDown = true;
                        $.vectorY++;
                    }
                }
                if (Key.isDown(68)) {
                    $.isDirectionKeyDown = true;
                    $.vectorX--;
                }
                if (Key.isDown(83)) {
                    $.isDirectionKeyDown = true;
                    $.vectorY--;
                }
            } else {
                if (Key.isDown(39)) {
                    $.isDirectionKeyDown = true;
                    $.vectorX++;
                }
                if (Key.isDown(37)) {
                    $.isDirectionKeyDown = true;
                    $.vectorX--;
                }
                if (Key.isDown(38)) {
                    $.isDirectionKeyDown = true;
                    $.vectorY--;
                }
                if (Key.isDown(40)) {
                    $.isDirectionKeyDown = true;
                    $.vectorY++;
                }
            }
            if (_root.saveFile?.data?.left) {
                $.vectorX *= -1;
                $.vectorY *= -1;
            }
        };
        /**
         * One frame of the room: death and revival, new familiars, the HUD, doors, waves of the challenge room, the reward for a cleared
         * room, pause, opened chests, picture quality and the look of the player. Calls all other parts of the logic.
         */
        $.onEnterFrame = function onEnterFrame() {
            if ($.itemCounts?.[Item.MomsKnife]) {
                safe($.itemCounts)[Item.ChocolateMilk] = safe($.itemCounts)[Item.Brimstone] = 0;
            }
            if ($.resetPlayerPose) {
                $.player?.sprite?.gotoAndStop?.(1);
                $.resetPlayerPose = false;
            }
            _root.wasCharging = $.chargeStartFrame != undefined;
            if ($.player?.isEnding) {
                if ($.gameOverTimer == 2) {
                    safe(_root.saveFile?.data).deads++;
                    if (!(_root.saveFile?.data?.deads < 100)) {
                        safe(_root.unlocks)[Unlock.PinkingShears] = true;
                    }
                }
                if ($.gameOverTimer > 1) {
                    if (!_root.itemCounts?.[Item.OneUp] && !(_root.itemCounts?.[Item.DeadCat] > 0)) {
                        if (!_root.deathMusic) {
                            _root.deathMusic = true;
                            _root.musicFadesOut = true;
                        }
                    }
                }
                if ($.gameOverTimer++ > 50) {
                    if (_root.itemCounts?.[Item.OneUp] || _root.itemCounts?.[Item.DeadCat] > 0) {
                        _root.soulHearts = 0;
                        // BUG OF THE ORIGINAL: Nothing sets `ahsut`, so this is always true. Eternal Edition asks for the number of
                        // monsters here. Effect: Whoever comes back to life in a room that was already cleared finds all its monsters
                        // again.
                        if (settings.questionableFixes ? $.lastEnemyCount > 0 : !($.ahsut > 0)) {
                            safe(_root.visitedRooms)[_root.currentRoom] = false;
                        }
                        _root.revivedBy = true;
                        if (!_root.itemCounts?.[Item.OneUp]) {
                            _root.revivedBy = 2;
                            safe(_root.itemCounts)[Item.DeadCat]--;
                            if (_root.character == Character.BlueBaby) {
                                _root.soulHearts = 1;
                                safe(_root.itemCounts)[Item.Dinner] += -$.player?.maxHp;
                            } else {
                                safe(_root.itemCounts)[Item.Dinner] += 1 - $.player?.maxHp;
                            }
                        } else if (_root.character == Character.BlueBaby) {
                            _root.soulHearts = 3;
                        }
                        // BUG OF THE ORIGINAL: 1up! gives back the red hearts, but nobody asks whether there is room for one. Dead Cat
                        // makes room, and ??? gets three soul hearts. Effect: Whoever has no room for red hearts and lives of soul hearts
                        // comes back with 1up! without any heart. The place of the hearts is empty, and the next hit of any kind kills him.
                        if (settings.questionableFixes) {
                            if (_root.itemCounts?.[Item.OneUp] && _root.character != Character.BlueBaby && $.player?.maxHp < 1) {
                            safe(_root.itemCounts)[Item.Dinner] += 1 - $.player?.maxHp;
                            }
                        }
                        safe(_root.itemCounts)[Item.OneUp] = 0;
                        _root.exitDoor = _root.exitDoor * 1 + 2;
                        if (!(_root.exitDoor < 4)) {
                            _root.exitDoor -= 4;
                        }
                        _root.playerStartX = 320;
                        _root.playerEntryY = 400;
                        $.hidePlayerThings();
                        _root.oldRoomBitmap?.fillRect?.(_root.oldRoomBitmap?.rectangle, 0);
                        _root.oldRoomBitmap?.draw?.(this);
                        safe(_root.oldRoomClip)._x = 0;
                        safe(_root.oldRoomClip)._y = 0;
                        safe(_root.oldRoomClip)._visible = true;
                        _root.currentRoom = _root.previousRoom;
                        if (!(_root.currentRoom > 0)) {
                            _root.previousRoom = _root.currentRoom = RoomCell.Start;
                        }
                        _root.playerHp = 1000;
                        _root.playGetUp = true;
                        $.leaveRoom();
                        _root.gotoAndStop("reset");
                        if (gone($)) return;
                    } else {
                        _root.minimapBitmap?.fillRect?.(_root.minimapBitmap?.rectangle, 0);
                        _root.hud?.pauseMenu?.gotoAndStop?.(3);
                        if (!($.lastDamageSource > 0)) {
                            $.lastDamageSource = 1;
                        }
                        _root.hud?.pauseMenu?.killerPicture?.gotoAndStop?.(Math.round($.lastDamageSource));
                        _root.hud?.pauseMenu?.name?.gotoAndStop?.(Math.max(1, _root.character));
                        _root.hud?.pauseMenu?.deathPlace?.gotoAndStop?.(Math.max(1, _root.floorNumber));
                        $.onEnterFrame = undefined;
                    }
                }
            }
            safe($.player?.sprite?.holyAura)._visible = $.itemCounts?.[Item.TheWafer];
            if (safe($.player?.sprite?.shieldBubble)._visible = $.shieldTimer > 0) {
                if ($.shieldTimer < 50) {
                    if ($.shieldTimer % 5 == 0) {
                        if ($.shieldBlink = !$.shieldBlink) {
                            safe($.player?.sprite?.shieldBubble)._alpha = 100;
                        } else {
                            safe($.player?.sprite?.shieldBubble)._alpha = 0;
                        }
                    }
                }
            }
            if (eq($.roomFrame, $.teleportFrame)) {
                _root.exitDoor = undefined;
                _root.playSound("hell_portal1.wav");
                if ($.enemyCount != 0) {
                    safe(_root.visitedRooms)[_root.currentRoom] = false;
                }
                $.leaveRoom();
                if ($.teleportTarget) {
                    _root.currentRoom = $.teleportTarget;
                } else {
                    while (eq(_root.currentRoom, _root.previousRoom) || !_root.roomLayouts?.[_root.currentRoom] || _root.currentRoom > 150) {
                        _root.currentRoom = random(_root.roomLayouts?.length) + 1;
                    }
                }
                _root.arriveByTeleport = true;
                _root.exitDoor = undefined;
                _root.previousRoom = undefined;
                _root.gotoAndStop("reset");
                if (gone($)) return;
            }
            if ($.roomFrame % 3 == 0) {
                for ($.index of keys($.pendingExplosions)) {
                    $.spawnExplosion($.pendingExplosions?.[$.index]?.[0], $.pendingExplosions?.[$.index]?.[1], $.pendingExplosions?.[$.index]?.[2], $.pendingExplosions?.[$.index]?.[3]);
                }
                $.pendingExplosions = [];
            }
            if ($.itemCounts?.[Item.MomsKnife] && $.momsKnife == undefined && $.player?.sprite?._currentframe < 3) {
                $.momsKnife = $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Tear);
                $.attachPicture($.current, 501);
                safe($.current).heightOffset = undefined;
                safe($.current).isKnife = true;
            }
            if ($.itemCounts?.[Item.DeadCat] && !$.deadCatSpawned && $.player?.sprite?._currentframe < 3) {
                $.deadCatSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).extraLifeType = true;
            }
            if ($.itemCounts?.[Item.OneUp] && !$.oneUpSpawned && $.player?.sprite?._currentframe < 3) {
                $.oneUpSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).extraLifeType = 2;
            }
            if ($.itemCounts?.[Item.SackOfPennies] && !$.sackOfPenniesSpawned && $.player?.sprite?._currentframe < 3) {
                $.sackOfPenniesSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).pickupGiverType = 1;
            }
            if ($.itemCounts?.[Item.LittleChad] && !$.littleChadSpawned && $.player?.sprite?._currentframe < 3) {
                $.littleChadSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).pickupGiverType = 2;
            }
            if ($.itemCounts?.[Item.TheRelic] && !$.relicSpawned && $.player?.sprite?._currentframe < 3) {
                $.relicSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).pickupGiverType = 3;
            }
            if ($.itemCounts?.[Item.BombBag] && !$.bombBagSpawned && $.player?.sprite?._currentframe < 3) {
                $.bombBagSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).pickupGiverType = 4;
            }
            if ($.itemCounts?.[Item.CubeOfMeat] && !$.cubeOfMeatSpawned && $.player?.sprite?._currentframe < 3) {
                $.cubeOfMeatSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).meatLevel = true;
            }
            if ($.itemCounts?.[Item.CubeOfMeat] > 4 && !$.secondMeatSpawned && $.player?.sprite?._currentframe < 3) {
                $.secondMeatSpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).meatLevel = true;
                safe($.current).isSecondMeat = true;
            }
            if (Math.min(2, $.itemCounts?.[Item.GuardianAngel]) > $.guardianAngelCount && $.player?.sprite?._currentframe < 3) {
                $.guardianAngelCount++;
                $.other = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.other).isGuardianAngel = true;
            }
            if (Math.min(2, $.itemCounts?.[Item.BrotherBobby] + $.itemCounts?.[Item.SisterMaggy] + $.itemCounts?.[Item.RoboBaby] + $.itemCounts?.[Item.LittleGish] + $.itemCounts?.[Item.LittleSteve] + $.itemCounts?.[Item.DemonBaby]) > $.shootingFamiliarCount && $.player?.sprite?._currentframe < 3) {
                $.shootingFamiliarCount++;
                $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
            }
            if ($.itemCounts?.[Item.DeadBird] == 0.55) {
                safe($.itemCounts)[Item.DeadBird] = 0;
                $.other = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.other).birdType = true;
            }
            if ($.bodyFamiliarPending && $.player?.sprite?._currentframe < 3) {
                $.bodyFamiliarPending = false;
                $.other = $.spawnAtFreeSpot($.current?.positionX, $.current?.positionY, 0, Kind.Familiar);
                safe($.other).meatLevel = 5;
                $.setTint($.other, _root.playerTint?.[0], _root.playerTint?.[1], _root.playerTint?.[2], 0, 0, 0);
            }
            if (Math.min(3, $.itemCounts?.[Item.HaloOfFlies] * 2) > $.haloFlyCount && $.player?.sprite?._currentframe < 3) {
                $.haloFlyCount++;
                $.current = $.createThing($.player?.positionX, $.player?.positionY, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).isFly = true;
            }
            if (Math.min(1, $.itemCounts?.[Item.DistantAdmiration]) > $.distantAdmirationCount && $.player?.sprite?._currentframe < 3) {
                $.distantAdmirationCount++;
                $.current = $.createThing($.player?.positionX, $.player?.positionY, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).isFly = true;
                safe($.current).altState = true;
            }
            if (Math.min(1, $.itemCounts?.[Item.ForeverAlone]) > $.foreverAloneCount && $.player?.sprite?._currentframe < 3) {
                $.foreverAloneCount++;
                $.current = $.createThing($.player?.positionX, $.player?.positionY, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).isFly = true;
                safe($.current).altState = 2;
            }
            if ($.itemCounts?.[Item.LilChubby] && !$.littleChubbySpawned && $.player?.sprite?._currentframe < 3) {
                $.littleChubbySpawned = true;
                $.current = $.createThing($.player?.positionX, $.player?.positionY - 10, 0, 0, 0, 0, Kind.Familiar);
                safe($.current).isLittleChubby = true;
            }
            $.gibLoad += $.things?.length * 0.1 - 0.4;
            $.gibLoad *= 0.9;
            for ($.index of keys($.doors)) {
                $.current = $.doors?.[$.index];
                if ($.current?._visible && $.tileValues?.[$.current?.doorCell] == 0 && ($.framesSinceClear < 10 || $.current?.isSecretDoor)) {
                    safe($.current).isBlownOpen = true;
                    if ($.current?.isSecretDoor) {
                        $.revealSecretRoom?.();
                        $.current?.gotoAndStop?.(17);
                    } else if ($.momParts?.length > 4 || eq(_root.currentRoom, _root.miniBossRoom)) {
                        safe($.tileValues)[$.current?.doorCell] = 1;
                        safe($.current).isBlownOpen = false;
                    } else {
                        $.current?.gotoAndStop?.(5);
                    }
                }
                if ($.current?.isBlownOpen && $.tileValues?.[$.current?.doorCell] < 1) {
                    safe($.tileValues)[$.current?.doorCell] = 0.9;
                }
            }
            if ($.itemCounts?.[Item.PHD] && random(150) == 0) {
                $.choosePillEffect?.();
            }
            $.tmp1 = _root.activeItem;
            if ($.tmp1 < 1) {
                $.tmp1 = "empty";
                _root.itemCharge = 1;
                _root.hud?.item?.gotoAndStop?.(7);
                _root.hud?.item?.sprite?.gotoAndStop?.(20);
            }
            $.tmp10 = [3, 4, 2, 1, 3, 2];
            safe($.player).maxHp = Math.min($.tmp10?.[_root.character] + $.itemCounts?.[Item.Lunch] + $.itemCounts?.[Item.Dinner] + $.itemCounts?.[Item.OddMushroomLarge] + $.itemCounts?.[Item.Dessert] + $.itemCounts?.[Item.Breakfast] + $.itemCounts?.[Item.RottenMeat] + $.itemCounts?.[Item.MagicMushroom] + $.itemCounts?.[Item.TheHalo] + $.itemCounts?.[Item.LessThanThree] + $.itemCounts?.[Item.SuperBandage] + $.itemCounts?.[Item.BloodBag] + $.itemCounts?.[Item.RawLiver] * 2 + $.itemCounts?.[Item.BucketOfLard] * 2, 12);
            if (_root.character == Character.BlueBaby) {
                if ($.player?.maxHp > 0) {
                    safe(_root.itemCounts)[Item.Lunch]--;
                    safe($.itemCounts)[Item.Lunch] = _root.itemCounts?.[Item.Lunch];
                    _root.soulHearts++;
                }
                safe($.player).maxHp = 0;
            }
            if (!($.player?.maxHp < 7)) {
                safe(_root.unlocks)[Unlock.Magdalene] = true;
            }
            if ($.player?.hp > $.previousHp) {
                if ($.roomFrame > 10) {
                    if ($.player?.hp - $.previousHp > 0.55) {
                        $.heartFlashTimer = 7;
                    } else {
                        $.heartFlashTimer = 4;
                    }
                }
            }
            $.previousHp = $.player?.hp;
            if (_root.soulHearts > $.previousArmor) {
                if ($.roomFrame > 10) {
                    $.soulHeartFlashTimer = 7;
                }
            }
            if ($.player?.hp > 0) {
                safe($.player).hp = Math.max(0.5, Math.min($.player?.maxHp, $.player?.hp));
            }
            if (!(_root.itemCharge < 0.9)) {
                _root.itemCharge = 1;
                if (!(_root.hud?.item?._currentframe > 14)) {
                    _root.hud?.item?.nextFrame?.();
                } else if ($.chargeFlashTimer-- < 0) {
                    _root.hud?.item?.gotoAndStop?.(15);
                }
            } else if ($.chargeFlashTimer-- > 0) {
                _root.hud?.item?.gotoAndStop?.(16);
            } else {
                $.lastChargeFrame = _root.hud?.item?._currentframe;
                _root.hud?.item?.gotoAndStop?.(Math.round(_root.itemCharge * 6 - 0.5) + 1);
            }
            if (safe(_root.hud?.pillIcon)._visible = _root.heldPillOrCard != undefined) {
                $.tmp1 = _root.activeItem;
                _root.hud?.pillIcon?.sprite?.gotoAndStop?.(11);
                _root.hud?.pillIcon?.sprite?.p?.gotoAndStop?.(_root.heldPillOrCard);
                if (_root.heldPillOrCard > 6) {
                    safe(_root.hud?.pillLabel).caption = $.showCardName(_root.heldPillOrCard, true);
                } else {
                    $.tmp10 = !$.itemCounts?.[Item.LuckyFoot] && !$.itemCounts?.[Item.PHD];
                    $.tmp11 = Math.round(_root.pillEffects?.[_root.heldPillOrCard]);
                    if (!eq($.tmp11, _root.pillEffects?.[_root.heldPillOrCard])) {
                        $.tmp2 = true;
                    } else {
                        $.tmp2 = false;
                    }
                    if (!$.tmp10) {
                        $.tmp2 = true;
                    }
                    if (!_root.pillEffects?.[_root.heldPillOrCard]) {
                        $.tmp11 = "???";
                    } else {
                        switch (Math.round($.tmp11)) {
                            case 6:
                                if ($.player?.hp + _root.soulHearts > 1) {
                                    $.tmp11 = "Bad Trip!";
                                    break;
                                }
                            case 1:
                                $.tmp11 = "Full Health";
                                break;
                            case 2:
                                $.tmp11 = "I found Pills";
                                break;
                            case 3:
                                $.tmp11 = "Explosive Diarrhea!";
                                break;
                            case 4:
                                $.tmp11 = "Balls of Steel";
                                break;
                            case 5:
                                $.tmp11 = "Pretty Fly";
                                break;
                            case 7:
                                if (_root.character != Character.BlueBaby) {
                                    $.tmp13 = $.player?.maxHp;
                                } else {
                                    $.tmp13 = _root.soulHearts;
                                }
                                if (!($.tmp13 > 1) || $.tmp2) {
                                    $.tmp11 = "Health Up";
                                } else {
                                    $.tmp11 = "Health Down";
                                }
                                break;
                            case 8:
                                $.tmp11 = "Bombs are Key";
                                break;
                            case 9:
                                if ($.tmp2) {
                                    $.tmp11 = "Tears Up";
                                } else {
                                    $.tmp11 = "Tears Down";
                                }
                                break;
                            case 10:
                                if ($.tmp2 || $.itemCounts?.[Item.NumberOne] && _root.floorNumber < 8) {
                                    $.tmp11 = "Range Up";
                                } else {
                                    $.tmp11 = "Range Down";
                                }
                                break;
                            case 11:
                                if ($.tmp2) {
                                    $.tmp11 = "Speed Up";
                                } else {
                                    $.tmp11 = "Speed Down";
                                }
                                break;
                            case 12:
                                $.tmp11 = "Bad Gas";
                                break;
                            default:
                                $.tmp11 = "TelePills";
                        }
                    }
                    safe(_root.hud?.pillLabel).caption = $.tmp11;
                }
                $.tmp11 = _root.hud?.pillLabel?.caption?.split?.("");
                safe(_root.hud?.pillLabel?.labelBackground)._xscale = $.tmp11?.length * 7 + 20;
                safe(_root.hud?.pillIcon?.sprite)._alpha = 100;
                if (_root.hud?.pillLabel?._currentframe > 2) {
                    _root.hud?.pillLabel?.gotoAndStop?.(1);
                }
            } else {
                if (_root.hud?.pillLabel?._currentframe < 3) {
                    _root.hud?.pillLabel?.gotoAndStop?.(4);
                }
                safe(_root.hud?.item?.sprite)._alpha = 100;
            }
            if ($.tmp1 > 0 || $.tmp1 == "empty") {
                _root.hud?.item?.sprite?.gotoAndStop?.($.tmp1);
            }
            _root.keys = Math.min(99, _root.keys);
            _root.coins = Math.min(99, _root.coins);
            _root.bombs = Math.min(99, _root.bombs);
            if (!(_root.coins < 55)) {
                safe(_root.unlocks)[Unlock.Cain] = true;
            }
            safe(_root.hud).coinsText = _root.coins;
            safe(_root.hud).bombsText = _root.bombs;
            safe(_root.hud).keysText = _root.keys;
            $.tmp1 = 1;
            if ($.itemCounts?.[Item.OneUp]) {
                $.tmp1++;
            }
            if ($.itemCounts?.[Item.DeadCat]) {
                $.tmp1 += $.itemCounts?.[Item.DeadCat];
            }
            if ($.tmp1 > 1) {
                safe(_root.hud).livesText = "x" + $.tmp1;
            } else {
                safe(_root.hud).livesText = "";
            }
            safe(_root.hud).floorName = $.floorNames?.[_root.floorNumber];
            if (_root.hud?.keysText < 10) {
                safe(_root.hud).keysText = "0" + _root.hud?.keysText;
            }
            if (_root.hud?.bombsText < 10) {
                safe(_root.hud).bombsText = "0" + _root.hud?.bombsText;
            }
            if (_root.hud?.coinsText < 10) {
                safe(_root.hud).coinsText = "0" + _root.hud?.coinsText;
            }
            _root.playerMaxHp = $.player?.maxHp;
            _root.playerHp = $.player?.hp;
            if ($.roomFrame % 7 == 0) {
                if ($.blackBloodMode == 2) {
                    $.stainColor = new flash.geom.ColorTransform();
                    safe($.stainColor).redMultiplier = 0;
                    safe($.stainColor).greenMultiplier = 0;
                    safe($.stainColor).blueMultiplier = 0;
                } else if ($.blackBloodMode) {
                    $.stainColor = new flash.geom.ColorTransform();
                    safe($.stainColor).redMultiplier = 0.15 + Math.random() * 0.15;
                    safe($.stainColor).greenMultiplier = 0.15 + Math.random() * 0.15;
                    safe($.stainColor).blueMultiplier = 0.15 + Math.random() * 0.15;
                } else {
                    $.stainColor = new flash.geom.ColorTransform();
                    safe($.stainColor).redMultiplier = 0.85 + Math.random() * 0.15;
                    safe($.stainColor).greenMultiplier = 0.85 + Math.random() * 0.15;
                    safe($.stainColor).blueMultiplier = 0.85 + Math.random() * 0.15;
                }
            }
            $.current = _root.hud?.heartBar;
            $.tmp1 = _root.soulHearts;
            $.tmp2 = $.heartFlashTimer-- > 0;
            $.tmp3 = $.soulHeartFlashTimer-- > 0;
            $.previousArmor = _root.soulHearts;
            for ($.index = 0; $.index < 12; $.index++) {
                $.other = ($.current as unknown as Page)?.["h" + $.index as `h${number}`] as unknown as Picture;
                if (!($.index < $.player?.maxHp)) {
                    if ($.tmp1-- > 0) {
                        safe($.other)._visible = true;
                        if ($.tmp1 > -0.5) {
                            $.other?.gotoAndStop?.(5);
                        } else {
                            $.other?.gotoAndStop?.(6);
                        }
                        if ($.tmp3) {
                            $.setTint($.other, 1.6, 1.6, 2, 20, 20, 60);
                        } else {
                            $.setTint($.other, 1, 1, 1, 0, 0, 0);
                        }
                    } else {
                        safe($.other)._visible = false;
                    }
                } else {
                    safe($.other)._visible = true;
                    $.other?.gotoAndStop?.(Math.max(1, Math.min(3, ($.index - $.player?.hp) * 2 + 3)));
                    if ($.tmp2 && $.other?._currentframe != 3) {
                        $.setTint($.other, 2, 1.6, 1.6, 100, 0, 0);
                    } else {
                        $.setTint($.other, 1, 1, 1, 0, 0, 0);
                    }
                }
            }
            $.other = ($.current as unknown as Page)?.h0 as unknown as Picture;
            if (!$.tmp2) {
                if ($.player?.hp < 1 && !($.player?.maxHp < 1)) {
                    if ($.roomFrame % 10 == 0) {
                        if ($.roomFrame % 20 == 0) {
                            $.setTint($.other, 2, 1.6, 1.6, 100, 0, 0);
                        } else {
                            $.setTint($.other, 1, 1, 1, 0, 0, 0);
                        }
                    }
                } else {
                    $.setTint($.other, 1, 1, 1, 0, 0, 0);
                }
            }
            if ($.getVectorLength($._x, $._y) < 2) {
                safe(_root.oldRoomClip)._visible = false;
                $._x = $._y = 0;
            } else if (_root.exitDoor != undefined) {
                $.aux1 = 0.5 + Math.min($.getVectorLength($._x, $._y) * 0.004, 0.22);
                $._x *= $.aux1;
                $._y *= $.aux1;
                safe(_root.oldRoomClip)._x = $._x - $.slideStartX;
                safe(_root.oldRoomClip)._y = $._y - $.slideStartY;
                safe(_root.oldRoomClip)._visible = true;
            }
            $.tmp1 = 40;
            if ($.slideStartY > 0) {
                safe(_root.oldRoomClip)._y += $.tmp1;
            } else if ($.slideStartY < 0) {
                safe(_root.oldRoomClip)._y -= $.tmp1;
            }
            if (Key.isDown(82)) {
                if ($.restartKeyTimer++ > 30) {
                    $.startNextFloor(true);
                    if (gone($)) return;
                }
            } else {
                $.restartKeyTimer = 0;
            }
            if (Key.isDown(79)) {
                $.isRunning = false;
                _root.hud?.pauseMenu?.gotoAndStop?.(5);
            }
            if (Key.isDown(73)) {
            }
            $.canSearchPath = true;
            if (!$.isRoomSetUp) {
                $.isRoomSetUp = true;
                if (_root.currentRoom == 80) {
                    $.boss?.swapDepths?.(1002088);
                    for ($.index of keys($.tileValues)) {
                        $.getTilePosition($.index);
                        if ($.vectorX > 440) {
                            safe($.tileValues)[$.index] = 1;
                        }
                    }
                }
            } else if (!$.isRoomBuilt) {
                $.isRoomBuilt = true;
                $.setUpRoom();
                _root.black?.prevFrame?.();
            } else {
                _root.isHealthFull = !($.player?.hp + _root.soulHearts < $.player?.maxHp);
                if ($.challengeStage) {
                    $.tmp1 = !!(_root.challengeDone || (_root.isHealthFull || eq(_root.currentRoom, _root.challengeRoom)) && $.challengeStage == 1) && $.enemyCount == 0;
                    for ($.index of keys($.doors)) {
                        $.current = $.doors?.[$.index];
                        if ($.current?.isChallengeDoor) {
                            if (!$.tmp1) {
                                $.aux1 = $.current?.doorCell;
                                safe($.tileValues)[$.aux1] = 1;
                                safe($.solidTiles)[$.aux1] = 1;
                                $.current?.gotoAndStop?.(26);
                            } else {
                                $.aux1 = $.current?.doorCell;
                                safe($.tileValues)[$.aux1] = 0;
                                safe($.solidTiles)[$.aux1] = 0;
                                if ($.current?._currentframe != 27 && $.current?._currentframe != 25) {
                                    $.current?.gotoAndStop?.(25);
                                }
                            }
                        }
                    }
                    if ($.challengeStage > 1 && !_root.challengeDone) {
                        if (!_root.fightMusic) {
                            _root.fightMusic = true;
                            _root.musicFadesOut = true;
                            safe(_root.jingle).isFadingOut = true;
                        }
                        if ($.enemyCount == 0) {
                            if ($.challengeTimer++ > 50) {
                                $.maxBossCount = 0;
                                $.tmp1 = _root.areBossesSwapped;
                                if (_root.floorNumber % 2 == 1) {
                                    $.tmp1 = !$.tmp1;
                                }
                                $.debugMessage = $.tmp1;
                                if (_root.floorNumber < 3) {
                                    if ($.tmp1) {
                                        $.tmp0 = [18, 5, 14, 5, 10, 4];
                                    } else {
                                        $.tmp0 = [29, 3, 12, 3, 15, 2];
                                    }
                                } else if (_root.floorNumber < 5) {
                                    if ($.tmp1) {
                                        $.tmp0 = [23, 5, 24, 4, 26, 4];
                                    } else {
                                        $.tmp0 = [31, 5, 22, 3, 27, 3];
                                    }
                                } else if (_root.floorNumber < 7) {
                                    if ($.tmp1) {
                                        $.tmp0 = [38, 4, 29, 5, 41, 4];
                                    } else {
                                        $.tmp0 = [39, 3, 34, 4, 24.4, 4];
                                    }
                                } else if ($.tmp1) {
                                    $.tmp0 = [19, 3, 28, 4, 20, 2];
                                } else {
                                    $.tmp0 = [71, 1, 69, 1, 28, 1];
                                }
                                $.tmp1 = $.tmp0?.[($.challengeStage - 2) * 2];
                                $.tmp2 = $.tmp0?.[($.challengeStage - 2) * 2 + 1];
                                $.tmp3 = 0;
                                $.tmp6 = 3.141592653589793 / $.tmp2 * 2;
                                for ($.index = 0; $.index < $.tmp2; $.index++) {
                                    $.tmp4 = Math.sin($.tmp3) * 200 + 320;
                                    $.tmp5 = Math.cos($.tmp3) * 180 + 250;
                                    if ($.getDistanceWithin($.tmp4, $.tmp5, $.player?.positionX, $.player?.positionY, 40)) {
                                        $.tmp3 += $.tmp6 / 2;
                                        $.index--;
                                    } else {
                                        $.tmp3 += $.tmp6;
                                        _root.playSound("summonsound.wav", 150);
                                        if ($.tmp1 == 19 || $.tmp1 == 28) {
                                            $.spawnAtFreeSpot($.tmp4 + 10, $.tmp5, 0, $.tmp1);
                                            $.spawnAtFreeSpot($.tmp4, $.tmp5, 0, $.tmp1);
                                            if ($.tmp1 == 28) {
                                                $.spawnAtFreeSpot($.tmp4 - 10, $.tmp5, 0, $.tmp1);
                                            }
                                            if ($.tmp1 == 28 && $.tmp2 > 2) {
                                                $.tmp1 = 23;
                                            }
                                        } else {
                                            $.spawnAtFreeSpot($.tmp4, $.tmp5, 0, $.tmp1);
                                        }
                                    }
                                }
                                $.challengeStage++;
                                if ($.challengeStage > 4) {
                                    $.framesSinceClear = 7;
                                    _root.challengeDone = true;
                                }
                                $.challengeTimer = 30;
                            }
                        }
                    }
                }
                if ($.enemyCount == 0 && $.isRunning) {
                    $.framesSinceClear++;
                    if ($.framesSinceClear == 10) {
                        if ($.roomFrame > 20) {
                            _root.playSound("Door_Heavy_Open.mp");
                        }
                        for ($.index of keys($.doors)) {
                            $.current = $.doors?.[$.index];
                            $.hasNoEffect = false;
                            if ($.current?.isSecretDoor) {
                                $.hasNoEffect = true;
                            } else if ($.current?.isTreasureDoor) {
                                if (_root.treasureUnlocked) {
                                    $.current?.gotoAndStop?.(33);
                                } else {
                                    $.hasNoEffect = true;
                                }
                            } else if ($.current?.shop) {
                                if (_root.shopUnlocked) {
                                    $.current?.gotoAndStop?.(1);
                                } else {
                                    $.hasNoEffect = true;
                                }
                            } else if ($.current?.isArcadeDoor) {
                                if (_root.arcadeUnlocked) {
                                    $.current?.gotoAndStop?.(21);
                                } else {
                                    $.hasNoEffect = true;
                                }
                            } else if ($.current?.isChallengeDoor) {
                                if ($.roomFrame < 15) {
                                    $.current?.gotoAndStop?.(27);
                                }
                            } else if ($.current?.isDevilDoor) {
                                if ($.isDevilRoom) {
                                    $.current?.gotoAndStop?.(19);
                                } else {
                                    $.tmp1 = Math.min(0.3, $.itemCounts?.[Item.Pentagram] * 0.2) + 0.01;
                                    if (_root.activeItem == ActiveItem.TheBookOfBelial) {
                                        $.tmp1 += 0.25;
                                    }
                                    if (_root.activeItem == ActiveItem.BookOfRevelations) {
                                        $.tmp1 += 0.35;
                                    }
                                    if (_root.beggarKilled) {
                                        $.tmp1 += 0.35;
                                    }
                                    if ($.unhurtInRoom) {
                                        $.tmp1 += 0.35;
                                    }
                                    if (_root.devilRoomState) {
                                        $.tmp1 += 0.99;
                                    }
                                    if (_root.lastDevilFloor + 3 > _root.floorNumber) {
                                        $.tmp1 *= 0.5;
                                    }
                                    if (_root.lastDevilFloor + 2 > _root.floorNumber) {
                                        $.tmp1 *= 0.5;
                                    }
                                    if ((Math.random() < $.tmp1 || $.isDevilRoom) && _root.devilRoomState != 3 && _root.floorNumber != 1 && _root.floorNumber != 9) {
                                        _root.devilRoomState = 2;
                                        if ($.roomFrame < 30) {
                                            $.current?.gotoAndStop?.(19);
                                        } else {
                                            $.current?.gotoAndStop?.(18);
                                        }
                                        _root.lastDevilFloor = _root.floorNumber;
                                        if (_root.fallenState == 0) {
                                            _root.fallenState = 1;
                                        }
                                    } else {
                                        _root.devilRoomState = 3;
                                        $.hasNoEffect = true;
                                    }
                                }
                            } else if ($.current?.belongsToBoss) {
                                if ($.roomFrame < 30) {
                                    $.current?.gotoAndStop?.(13);
                                } else {
                                    $.current?.gotoAndStop?.(15);
                                }
                            } else {
                                $.current?.gotoAndStop?.(3);
                                if ($.roomFrame < 30) {
                                    $.current?.p?.gotoAndStop?.($.current?.p?._totalframes);
                                }
                            }
                            if ($.current?._visible && !$.hasNoEffect) {
                                $.aux1 = $.current?.doorCell;
                                safe($.tileValues)[$.aux1] = 0;
                                safe($.solidTiles)[$.aux1] = 0;
                            }
                        }
                        if ($.roomFrame > 30) {
                            if ($.itemCounts?.[Item.SackOfPennies] || $.itemCounts?.[Item.LittleChad] || $.itemCounts?.[Item.TheRelic] || $.itemCounts?.[Item.BombBag]) {
                                $.tmp1 = $.itemCounts?.[Item.SackOfPennies] + ($.itemCounts?.[Item.LittleChad] + $.itemCounts?.[Item.TheRelic] * 2 + $.itemCounts?.[Item.BombBag]) * 1.1;
                                _root.pickupGiverCharge += 0.5 / $.tmp1;
                            }
                            $.tmp1 = $.roomsToCharge?.[_root.activeItem];
                            if (_root.itemCharge < 1) {
                                _root.itemCharge += 1 / $.tmp1;
                                $.chargeFlashTimer = 5;
                                if (_root.itemCharge < 1) {
                                    _root.playSound("beep.wav");
                                } else {
                                    _root.playSound("itemrecharge.wav");
                                }
                            }
                            if (eq(_root.bossRoom, _root.currentRoom)) {
                                $.rewardBossKill();
                                $.mustClearTiles = true;
                            } else {
                                if (_root.fightMusic && !$.fightMusicEnded) {
                                    $.fightMusicEnded = true;
                                    safe(_root.music).isFinished = true;
                                    _root.bossMusic = true;
                                }
                                $.tmp1 = Math.random();
                                if ($.itemCounts?.[Item.LuckyFoot]) {
                                    $.tmp1 = $.tmp1 * 0.9 + 0.1;
                                }
                                if ($.tmp1 > 0.22) {
                                    if ($.tmp1 < 0.3) {
                                        if (random(2) == 0) {
                                            $.tmp0 = 5.3;
                                        } else {
                                            $.tmp0 = 5.07;
                                        }
                                    } else if ($.tmp1 < 0.45) {
                                        $.tmp0 = 5.02;
                                    } else if ($.tmp1 < 0.6) {
                                        $.tmp0 = 5.01;
                                    } else if ($.tmp1 < 0.8 - _root.floorNumber * 0.01) {
                                        $.tmp0 = 5.03;
                                    } else if ($.tmp1 < 0.95) {
                                        $.tmp0 = 5.04;
                                    } else {
                                        $.tmp0 = 5.05;
                                    }
                                    $.spawnAtFreeSpot(320, 280, 0, $.tmp0);
                                }
                            }
                        }
                    }
                    $.hasBeenClear = true;
                } else if (!$.hasBeenClear) {
                    $.framesSinceClear = 0;
                }
            }
            for ($.index of keys($.drawer)) {
                $.drawer?.[$.index]?.clear?.();
            }
            if (!Key.isDown(80) && !Key.isDown(27)) {
                $.pauseKeyReleased = true;
            }
            if (_root.unlockWindow?._currentframe != 1 || _root.itemOverlay?._currentframe != 1) {
                $.pausedByOverlay = true;
                $.isRunning = false;
            }
            $.flyCount = 0;
            if (!$.isRunning) {
                if ($.pausedByOverlay) {
                    $.isRunning = true;
                    $.pausedByOverlay = false;
                    if (($.player?.sprite?._currentframe != 4 || $.player?.sprite?.sprite?.sprite?._currentframe > 9) && ($.player?.sprite?._currentframe != 11 || $.player?.sprite?.sprite?.sprite?._currentframe > 9)) {
                        $.takePauseSnapshot();
                    }
                } else if ($.gameOverTimer == 0 && _root.hud?.pauseMenu?._currentframe == 1) {
                    _root.hud?.pauseMenu?.gotoAndStop?.(2);
                    $.takePauseSnapshot();
                }
                if (Key.isDown(80) && $.pauseKeyReleased) {
                    $.isRunning = true;
                    $.pauseKeyReleased = false;
                }
                $.isSpaceHandled = true;
                _root.hud?.pauseMenu?.speedBar?.gotoAndStop?.(Math.min(1 + Math.max(1, Math.round((_root.playerSpeed - 0.8) * 4)), 8));
                _root.hud?.pauseMenu?.st1?.gotoAndStop?.(Math.min(Math.max(1, Math.round(12 - _root.tearDelay)), 8));
                _root.hud?.pauseMenu?.damageBar?.gotoAndStop?.(Math.max(1, Math.min(1 + Math.round((_root.tearDamage - 2.4) * 1.1), 8)));
                _root.hud?.pauseMenu?.rangeBar?.gotoAndStop?.(Math.max(1, Math.min(1 + Math.round((_root.tearRange - 20) / 4), 8)));
            } else {
                if ($.pauseSnapshot != undefined) {
                    $.pauseSnapshot = undefined;
                    $.pauseSnapshotClip?.swapDepths?.(100);
                    removeMovieClip($.pauseSnapshotClip);
                }
                $.startProfiling(0);
                $.freezeTimer--;
                $.enemySlowTimer--;
                $.playerSlowTimer--;
                $.fearTimer--;
                $.shieldTimer--;
                $.unicornTimer--;
                if ($.unicornTimer < -1) {
                    $.isGamekidActive = false;
                }
                if ($.itemCounts?.[Item.TheBattery] && $.enemyCount != 0 && _root.itemCharge - 0.5 < $.lowestItemCharge && _root.itemCharge < 1 && $.unusedChargeDelay-- < 0 && !eq(_root.currentRoom, _root.arcadeRoom)) {
                    $.lowestItemCharge = Math.min(_root.itemCharge, $.lowestItemCharge);
                    _root.itemCharge += 0.0004;
                    if ($.lastChargeFrame != _root.hud?.item?._currentframe && _root.hud?.item?._currentframe < 15) {
                        _root.playSound("batterycharge.mp");
                        $.createEffect("batter", $.player?.positionX, $.player?.positionY - 20, 0, 100, $.player?.drawDepth + 5000);
                    }
                }
                _root.hud?.pauseMenu?.gotoAndStop?.(1);
                $.roomFrame++;
                _root.debugText = "";
                if ($.framesSinceClear > 10) {
                    for ($.index of keys($.doors)) {
                        $.current = $.doors?.[$.index];
                        if (_root.keys > 0 && $.getDistanceWithin($.current?._x, $.current?._y, $.player?.positionX, $.player?.positionY, 60) && eq($.pushedTile, $.current?.doorCell)) {
                            if ($.current?.shop || $.current?.isTreasureDoor) {
                                $.aux1 = $.current?.doorCell;
                                safe($.tileValues)[$.aux1] = 0;
                                safe($.solidTiles)[$.aux1] = 0;
                                if (!_root.shopUnlocked && $.current?.shop) {
                                    $.current?.gotoAndStop?.(8);
                                    _root.keys--;
                                    _root.shopUnlocked = true;
                                    _root.playSound("Unlock00.wav", 100);
                                }
                                if (!_root.treasureUnlocked && $.current?.isTreasureDoor) {
                                    $.current?.gotoAndStop?.(31);
                                    _root.keys--;
                                    _root.treasureUnlocked = true;
                                    _root.playSound("Unlock00.wav", 100);
                                }
                            }
                        }
                        if ($.current?.isArcadeDoor && _root.coins > 0 && $.getDistanceWithin($.current?._x, $.current?._y, $.player?.positionX, $.player?.positionY, 60) && eq($.pushedTile, $.current?.doorCell)) {
                            $.aux1 = $.current?.doorCell;
                            safe($.tileValues)[$.aux1] = 0;
                            safe($.solidTiles)[$.aux1] = 0;
                            if (!_root.arcadeUnlocked) {
                                $.current?.gotoAndStop?.(22);
                                _root.coins--;
                                _root.arcadeUnlocked = true;
                                _root.playSound("Coin_Slot.mp", 100);
                            }
                        }
                    }
                }
                _root.p?.gotoAndStop?.(1);
                if (either(Key.isDown(27), Key.isDown(80)) && $.pauseKeyReleased) {
                    _root.p?.gotoAndStop?.(_root.pinfo);
                    $.isRunning = false;
                    $.pauseKeyReleased = false;
                }
                $.startProfiling(1);
                $.tmp0 = $.roomFrame % 2 + 1;
                for ($.index of keys($.effects)) {
                    $.current = $.effects?.[$.index];
                    if ($.current?.isFinished) {
                        removeMovieClip($.effects?.[$.index]);
                        $.effects?.splice?.($.index, 1);
                    } else if ($.current?.staysDuringFight && $.lastEnemyCount > 0) {
                        $.current?.stop?.();
                    } else {
                        $.current?.nextFrame?.();
                    }
                }
                $.runGameLogic();
                if (gone($)) return;
                if ($.cellsBetweenPits?.length > 0) {
                    $.drawCellsBetweenPits();
                    $.cellsBetweenPits = [];
                    $.otherBlastedCells = [];
                }
                $.updatePlayer();
                if (gone($)) return;
                $.startProfiling(2);
                $.updatePhysics();
                if (gone($)) return;
                $.stopProfiling(2);
                $.massShare = 0.7;
                if ($.roomFrame % 1000 == 999) {
                    $.tmp1 = new Array();
                    for ($.index of keys($.tileValues)) {
                        safe($.tmp1)[$.index] = $.tileValues?.[$.index];
                    }
                    $.tileValues = new Array($.tmp1?.length);
                    for ($.index of keys($.tmp1)) {
                        safe($.tileValues)[$.index] = $.tmp1?.[$.index];
                    }
                }
                $.aux1 = _root.debugText;
                _root.debugText = " ";
                for ($.index = 0; $.index < $.sectionTimes?.length; $.index++) {
                    safe($.sectionTimes)[$.index] *= 0.96;
                    _root.debugText += " - " + Math.round($.sectionTimes?.[$.index] * 100) / 100;
                }
                $.tmp1 = getTimer();
                if ($.roomFrame > 35 || _root.currentRoom != RoomCell.Start) {
                    $.averageFps *= 0.9;
                    $.averageFps += Math.max(1, 1000 / ($.tmp1 - $.lastFrameTime) * 0.1);
                }
                $.isAutoQuality = _root.saveFile?.data?.qqal == "AUTO" || _root.saveFile?.data?.qqal == undefined;
                if ($.isAutoQuality) {
                    if ($.averageFps < 14) {
                        if ($._quality == "MEDIUM") {
                            $._quality = "LOW";
                        }
                    }
                    if ($.averageFps < 26) {
                        if ($._quality == "HIGH") {
                            $._quality = "MEDIUM";
                        }
                    }
                    if ($.averageFps > 29.4 && $._quality == "MEDIUM" || $.averageFps > 25 && $._quality == "LOW") {
                        if ($.qualityRaiseTimer++ > 100) {
                            $.qualityRaiseTimer = 0;
                            if ($._quality == "MEDIUM") {
                                $._quality = "HIGH";
                            } else if ($._quality == "LOW") {
                                $._quality = "MEDIUM";
                            }
                        }
                    } else {
                        $.qualityRaiseTimer = 0;
                    }
                }
                $.lastFrameTime = $.tmp1;
                _root.debugText = $._quality + " fps:" + Math.round($.averageFps) + "  " + _root.debugText + "\nf:" + Math.round(_root.tearDelay) + " d:" + Math.round(_root.tearDamage * 10) / 10 + " r:" + Math.round(_root.tearRange * 10) / 10 + " " + $.getTileAt($.player?.positionX, $.player?.positionY) + " " + _root.tintedRocks?.[_root.currentRoom];
                _root.debugText = _root.debugText + "\n" + $.aux1;
                if ($.openingContainer != undefined) {
                    $.current = $.openingContainer;
                    $.openingContainer = undefined;
                    if (($.current as Thing | number) != 2) {
                        $.chestX = $.current?.positionX;
                        $.chestY = $.current?.positionY;
                    }
                    if (!$.current?.isEmpty) {
                        if ($.challengeStage == 1 && eq(_root.currentRoom, _root.challengeRoom)) {
                            $.challengeStage = 2;
                        }
                        safe($.current).isEmpty = true;
                        if ($.current?.sprite?._currentframe == 8 && $.current?.subtype == 1) {
                            $.tmp10 = 1 + random(2);
                        } else if ($.current?.sprite?._currentframe == 6) {
                            $.tmp10 = Math.max(2, random(8) - 1);
                        } else {
                            $.tmp10 = Math.max(2, random(4) - 1);
                        }
                        for ($.j = 0; $.j < $.tmp10 && !$.current?.isFinished; $.j++) {
                            $.tmp12 = 1;
                            $.tmp1 = Math.random();
                            if (either(_root.unlocks?.[Unlock.SmallRock] && random(10) == 0 && ($.current as Thing | number) == 2, random(5) == 0 && $.current?.sprite?._currentframe == 6) && $.j == 0 && (($.current as Thing | number) != 2 || !$.itemCounts?.[Item.TheSmallRock])) {
                                $.tmp1 = 70;
                                $.distance = $.getDistanceWithin($.chestX, $.chestY, $.player?.positionX, $.player?.positionY, $.tmp1);
                                if ($.distance < $.tmp1) {
                                    $.distance = ($.tmp1 - $.distance) / $.distance * 0.4;
                                    safe($.player).velocityX -= $.vectorX * $.distance;
                                    safe($.player).velocityY -= $.vectorY * $.distance;
                                }
                                $.tmp0 = 5.1;
                                safe($.current).isFinished = true;
                                $.itemFromChest = true;
                            } else if (random(5) == 0 && $.j == 0 && ($.current as Thing | number) != 2) {
                                $.tmp1 = 70;
                                $.distance = $.getDistanceWithin($.chestX, $.chestY, $.player?.positionX, $.player?.positionY, $.tmp1);
                                if ($.distance < $.tmp1) {
                                    $.distance = ($.tmp1 - $.distance) / $.distance * 0.4;
                                    safe($.player).velocityX -= $.vectorX * $.distance;
                                    safe($.player).velocityY -= $.vectorY * $.distance;
                                }
                                if ($.current?.sprite?._currentframe == 6) {
                                    $.tmp0 = 5.3;
                                } else {
                                    $.tmp0 = 5.07;
                                }
                                $.tmp10 = -100;
                            } else if ($.tmp1 < 0.35 && ($.current as Thing | number) != 2) {
                                $.tmp0 = 5.02;
                                $.tmp12 = random(3) + 1;
                            } else if ($.tmp1 < 0.55 || $.tmp1 < 0.6 && ($.current as Thing | number) == 2) {
                                $.tmp0 = 5;
                            } else if ($.tmp1 < 0.7) {
                                $.tmp0 = 5.03;
                                if (($.current as Thing | number) == 2) {
                                    $.tmp10 = -100;
                                }
                            } else if ($.tmp1 < 0.71 && $.j == 0) {
                                $.tmp0 = 5.05;
                                $.tmp10 = -100;
                            } else if (($.tmp1 < 0.72 || ($.current as Thing | number) == 2 && $.tmp1 < 0.9) && $.j == 0) {
                                $.tmp0 = 5.06;
                                $.tmp10 = -100;
                            } else {
                                $.tmp0 = 5.04;
                            }
                            if ($.current?.sprite?._currentframe == 8 && $.current?.subtype == 1) {
                                if (random(2) == 0) {
                                    $.tmp0 = 5.02;
                                    $.tmp12 = random(4) + 1;
                                } else {
                                    $.tmp0 = 5;
                                }
                            }
                            for ($.i = 0; $.i < $.tmp12; $.i++) {
                                $.tmp13 = 0;
                                while ($.tmp13++ < 10) {
                                    $.vectorX = $.getRandomVectorPart(5);
                                    $.vectorY = $.getRandomVectorPart(5);
                                    if (eq(_root.currentRoom, _root.challengeRoom)) {
                                        $.vectorX *= 0.4;
                                        $.vectorY *= 0.4;
                                    }
                                    if ($.isThinLineClear($.chestX, $.chestY, $.current?.positionX + $.vectorX * 7, $.current?.positionY + $.vectorY * 7)) {
                                        $.tmp13 = 1000;
                                    }
                                }
                                if ($.tmp0 == 5.05 || $.tmp0 == 5.06) {
                                    $.vectorX = 0;
                                    $.vectorY = 0;
                                    if (($.current as Thing | number) != 2) {
                                        $.chestY += 10;
                                    }
                                }
                                let trg2 = $.createThing($.chestX, $.chestY, 0, $.vectorX, $.vectorY, 0, $.tmp0);
                                safe(trg2).altState = true;
                                if ($.tmp0 == 5.1) {
                                    safe(trg2).frame -= 15;
                                    safe($.current).isFinished = true;
                                    if (($.current as Thing | number) == 2 && _root.unlocks?.[Unlock.SmallRock] && !$.itemCounts?.[Item.TheSmallRock]) {
                                        safe(trg2).altState = false;
                                        safe(trg2).item = Item.TheSmallRock;
                                    }
                                }
                                if ($.tmp0 == 5 && ($.current as Thing | number) == 2) {
                                    safe(trg2).subtype = 3;
                                }
                                if ($.tmp0 == 5.05 || $.tmp0 == 5.06) {
                                    if (($.current as Thing | number) != 2) {
                                        safe(trg2)._xscale = $.current?._xscale * 0.8;
                                        safe(trg2)._yscale = trg2?._xscale;
                                    }
                                }
                                if ($.tmp10 < 0) {
                                    break;
                                }
                            }
                        }
                        $.itemFromChest = false;
                    }
                }
                $.stopProfiling(0);
            }
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if ($.current?.variant) {
                    $.tmp1 = $.current?.variant;
                    if ($.current?.kind == Kind.Mulligan) {
                        $.current?.sprite?.variantSprite?.sprite?.gotoAndStop?.($.tmp1);
                        $.current?.sprite?.sprite?.variantSprite?.sprite?.gotoAndStop?.($.tmp1);
                        $.current?.sprite?.sprite?.sprite?.variantSprite?.sprite?.gotoAndStop?.($.tmp1);
                    } else {
                        $.current?.sprite?.variantSprite?.gotoAndStop?.($.tmp1);
                        $.current?.sprite?.sprite?.variantSprite?.gotoAndStop?.($.tmp1);
                        $.current?.sprite?.sprite?.sprite?.variantSprite?.gotoAndStop?.($.tmp1);
                        if ($.current?.kind == Kind.Eye) {
                            if ($.current?.sprite?._currentframe == 5) {
                                $.current?.sprite?.sprite?.gotoAndStop?.($.tmp1);
                            }
                            $.current?.sprite?.variantPicture?.gotoAndStop?.($.tmp1);
                            $.current?.sprite?.sprite?.variantPicture?.gotoAndStop?.($.tmp1);
                            $.current?.sprite?.sprite?.sprite?.variantPicture?.gotoAndStop?.($.tmp1);
                        }
                    }
                }
            }
            if ($.roomFrame % 50 == 0) {
                $.tmp1 = [];
                $.tmp2 = [];
                for ($.k = 0; $.k < $.things?.length; $.k++) {
                    safe($.tmp1)[$.k] = $.things?.[$.k];
                }
                for ($.k = 0; $.k < $.effects?.length; $.k++) {
                    safe($.tmp2)[$.k] = $.effects?.[$.k];
                }
                $.things = new Array($.tmp1?.length);
                $.effects = new Array($.tmp2?.length);
                for ($.k = 0; $.k < $.things?.length; $.k++) {
                    safe($.things)[$.k] = $.tmp1?.[$.k];
                }
                for ($.k = 0; $.k < $.effects?.length; $.k++) {
                    safe($.effects)[$.k] = $.tmp2?.[$.k];
                }
            }
            if ($.debugMessage) {
                _root.debugText = $.debugMessage;
            }
            $.current = $.player;
            if ($.current?.sprite?._currentframe != 1) {
                if ($.current?.sprite?._currentframe == 7 || $.current?.sprite?._currentframe == 8) {
                    $.playNextFrame();
                } else {
                    $.current?.sprite?.sprite?.gotoAndStop?.($.skin);
                    if ($.pauseSnapshot == undefined) {
                        if ($.playNextFrame($.current?.sprite?.sprite?.sprite, true) && $.current?.sprite?._currentframe != 6) {
                            $.resetPlayerPose = true;
                        }
                    }
                    if ($.current?.sprite?.sprite?.sprite?._currentframe == 32 && $.current?.sprite?._currentframe == 6) {
                        _root.playSound("isaacdies.wav");
                        if (!($.gameOverTimer > 0)) {
                            $.gameOverTimer = 1;
                        }
                    }
                }
            } else if ($.demonForm > 0) {
                $.skin = 7;
            }
            $.current?.sprite?.sprite?.sprite?.item?.sprite?.gotoAndStop?.($.current?.item);
            $.current?.sprite?.sprite?.sprite?.item?.sprite?.p?.gotoAndStop?.($.player?.pocketPicture);
            safe($.current?.sprite?.sprite?.sprite?.item?.sprite)._xscale = safe($.current?.sprite?.sprite?.sprite?.item?.sprite)._yscale = 10000 / $.player?._xscale;
            safe($.current?.sprite?.ponyHead)._visible = ($.current?.sprite?.body?._currentframe == 16 || $.current?.sprite?.body?._currentframe == 17 || $.current?.sprite?.body?._currentframe == 18) && $.current?.sprite?.body?.sprite?._currentframe != 2;
            if ($.current?.sprite?.ponyHead?._visible) {
                if ($.current?.sprite?.body?.sprite?._currentframe == 1) {
                    $.current?.sprite?.ponyHead?.gotoAndStop?.(1);
                } else {
                    $.current?.sprite?.ponyHead?.gotoAndStop?.(2);
                }
                safe($.current?.sprite?.ponyHead)._xscale = $.current?.sprite?.body?._xscale;
            }
            if ($.roomFrame > 2 && $.roomFrame < 15) {
                safe($.player)._visible = true;
            }
            if ($.trapdoorX > 0) {
                safe($.player).fire = 1000;
                safe($.player).positionX = $.trapdoorX;
                safe($.player).positionY = $.exitY;
                safe($.player).velocityX = 0;
                safe($.player).velocityY = 0;
            }
            for ($.index of keys($.things)) {
                $.current = $.things?.[$.index];
                if ($.current?.kind == Kind.StoneGrimace) {
                    safe($.current).positionX = $.current?.aimX;
                    safe($.current).positionY = $.current?.aimY;
                    safe($.current).velocityX = 0;
                    safe($.current).velocityY = 0;
                }
            }
        };
        $.layoutRanges = [2, 114, 57, 175, 2, 113, 60, 167, 2, 101, 53, 152, 2, 90, 46, 135, 2, 80];
        $.championColors = [[1, 0.1, 0.1], [0.5, 0.5, 0], [0.2, 0.5, 0.4], [1, 0.5, 0.5], [0.7, 0.45, 0.4], [0.1, 0.8, 0.2], [0.1, 1, 0.5], [0, 0.15, 0.15]];
        $.bossVariantColors = [0, [1, 0.6, 0.6], [0.6, 0.6, 0.6], [0.6, 1, 0.6], [0.6, 1, 1], [0.5, 0.7, 0.5], [1, 0.7, 0.5], [0.5, 0.7, 1], [0.5, 0.7, 0.7], [1, 0.7, 0.5], [0, 1.7, 1.1], [0.6, 0.7, 0.6], [1, 1, 0.5], [0.3, 0.7, 0.6], [1, 0.6, 0.6], [0.5, 0.5, 0.6]];
        $.floorNames = [0, "Basement 1", "Basement 2", "Caves 1", "Caves 2", "The Depths 1", "The Depths 2", "The Womb 1", "The Womb 2", "Sheol"];
        _root.debugText = undefined;
        $.gridLeft = 0;
        $.gridTop = 0;
        if (_root._xscale < 110) {
            $.roomBitmapWidth = 640;
            $.roomBitmapHeight = 480;
            $.bitmapScale = 1;
        } else if (_root._xscale < 135) {
            $.roomBitmapWidth = 800;
            $.roomBitmapHeight = 620;
            $.isUpscaled = true;
            $.bitmapScale = 1.25;
        } else {
            $.roomBitmapWidth = 1100;
            $.roomBitmapHeight = 800;
            $.isUpscaled = true;
            $.bitmapScale = 1.667;
        }
        $.gridCellSize = 100;
        $.gridCellCapacity = 10;
        safe($.tileClip)._visible = false;
        $.razorBonus = 0;
        if (!(_root.roomLayouts?.length > 1)) {
            $.tmp1 = getTimer() % 100;
            for ($.index = 0; $.index < $.tmp1; $.index++) {
                $.tmp2 = random(random(10)) * Math.random();
            }
            _root.fadeScreen(120);
            if (gone($)) return;
            if (_root.isNewRun || _root.activeItem == undefined) {
                _root.isNewRun = false;
                $.resetRun();
                if (gone($)) return;
            }
            _root.roomCount = 0;
            $.tmp6 = Math.min(20, random(2) + 5 + _root.floorNumber * 2.6);
            _root.tintedRocks = [];
            _root.roomBlownTiles = [];
            _root.roomBlockFrames = [];
            _root.roomPickups = [];
            _root.visitedRooms = [];
            _root.roomsSetUp = [];
            _root.seenRooms = [];
            _root.roomCraters = [];
            _root.shopUnlocked = false;
            _root.treasureUnlocked = _root.floorNumber == 1;
            _root.isSecretRoomFound = false;
            _root.miniBossRoomSeen = false;
            _root.arcadeUnlocked = false;
            _root.arcadeRoomSeen = false;
            _root.isChallengeDiscovered = false;
            _root.challengeDone = false;
            _root.isShopDiscovered = false;
            _root.isBossRoomDiscovered = false;
            _root.isTreasureKnown = false;
            _root.arcadeCounted = false;
            _root.mapPickupIcons = [];
            _root.isFloorRevealed = false;
            _root.savedCharges = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
            _root.devilRoomState = _root.floorNumber != 1;
            _root.beggarKilled = false;
            if (_root.floorNumber % 2 == 1) {
                _root.isHorsemanAvailable = _root.unlocks?.[Unlock.Harbingers];
                _root.isDukeGroupAvailable = true;
                _root.isGeminiGroupAvailable = _root.floorNumber < 4;
                _root.areBossesSwapped = _root.floorNumber < 4 && random(2);
                _root.swappedBoss = _root.floorNumber + 1;
            }
            $.generationAttempts = 0;
            if (_root.floorNumber == 1 || _root.floorNumber == 3 || _root.floorNumber == 5 || _root.floorNumber == 7) {
                _root.isUnhurt = true;
            }
            while ((_root.roomCount < $.tmp6 || !(_root.roomLayouts?.length > 1) || _root.bossRoom == 45 || _root.bossRoom == 25 || _root.bossRoom == 36 || _root.bossRoom == 34) && $.generationAttempts++ < 1000) {
                $.deadEnds = [];
                _root.roomLayouts = new Array(80);
                for ($.index = 0; $.index < 80; $.index++) {
                    safe(_root.roomLayouts)[$.index] = 0;
                }
                $.frontier = [];
                $.nextFrontier = [];
                $.tryAddRoom(35);
                $.tmp3 = random(4);
                $.tmp5 = 0;
                $.aux3 = 0;
                for ($.index = 0; $.index < 300; $.index++) {
                    safe($.nextFrontier)[$.nextFrontier?.length] = 0;
                    $.frontier = $.nextFrontier?.slice?.(0, -1);
                    $.nextFrontier = [];
                    if ($.tmp6 > 15) {
                        $.tryAddRoom(35);
                    }
                    for ($.k of keys($.frontier)) {
                        $.aux1 = $.frontier?.[$.k];
                        if ($.aux1 > 0) {
                            $.aux3 = $.aux1;
                        }
                        $.tmp8 = 0;
                        if (random(2) == 0 && $.aux1 % 10 < 9) {
                            $.tryAddRoom($.aux1 + 1);
                        }
                        if (random(2) == 0 && $.aux1 % 10 > 1) {
                            $.tryAddRoom($.aux1 - 1);
                        }
                        if (random(2) == 0 && $.aux1 < 70) {
                            $.tryAddRoom($.aux1 + 10);
                        }
                        if (random(2) == 0 && $.aux1 > 10) {
                            $.tryAddRoom($.aux1 - 10);
                        }
                        if ($.tmp8 == 0 && $.aux1 != 35) {
                            $.deadEnds?.push?.($.aux1);
                        }
                    }
                    if ($.nextFrontier?.length < 2) {
                        $.index -= 0.5;
                    }
                }
                _root.previousRoom = _root.currentRoom;
                _root.previousRoom = _root.currentRoom = RoomCell.Start;
                _root.roomCount = $.tmp5;
                _root.treasureRoom = _root.shopRoom = _root.bossRoom = $.deadEnds?.[$.deadEnds?.length - 1];
                _root.miniBossRoom = undefined;
                _root.arcadeRoom = undefined;
                _root.challengeRoom = undefined;
                if ((!($.deadEnds?.length < 5) || _root.floorNumber == 1 && !($.deadEnds?.length < 4)) && !eq(_root.bossRoom, _root.currentRoom) && _root.bossRoom > 0) {
                    while (eq(_root.shopRoom, _root.bossRoom) || !(_root.shopRoom > 0)) {
                        // BUG OF THE ORIGINAL: The numbers go from 1 to the length instead of from 0: the first dead end is never taken,
                        // and the last number finds nothing. Effect: The first dead end of a floor never becomes a special room.
                        _root.shopRoom = $.deadEnds?.[settings.questionableFixes ? random($.deadEnds?.length) : random($.deadEnds?.length) + 1];
                    }
                    while (eq(_root.treasureRoom, _root.bossRoom) || eq(_root.treasureRoom, _root.shopRoom) || !(_root.treasureRoom > 0)) {
                        // BUG OF THE ORIGINAL: The numbers go from 1 to the length instead of from 0: the first dead end is never taken,
                        // and the last number finds nothing. Effect: The first dead end of a floor never becomes a special room.
                        _root.treasureRoom = $.deadEnds?.[settings.questionableFixes ? random($.deadEnds?.length) : random($.deadEnds?.length) + 1];
                    }
                    $.tmp1 = 4;
                    if ($.deadEnds?.length > $.tmp1 && (random(2) == 0 || _root.floorNumber == 1) && _root.miniBossesLeft?.length > 0) {
                        while (eq(_root.miniBossRoom, _root.bossRoom) || eq(_root.miniBossRoom, _root.treasureRoom) || eq(_root.miniBossRoom, _root.shopRoom) || !(_root.miniBossRoom > 0)) {
                            // BUG OF THE ORIGINAL: The numbers go from 1 to the length instead of from 0: the first dead end is never
                            // taken, and the last number finds nothing. Effect: The first dead end of a floor never becomes a special room.
                            _root.miniBossRoom = $.deadEnds?.[settings.questionableFixes ? random($.deadEnds?.length) : random($.deadEnds?.length) + 1];
                        }
                        $.tmp1++;
                    }
                    if ($.deadEnds?.length > $.tmp1 && _root.isHealthFull && _root.floorNumber > 1 && (random(2) == 0 || _root.floorNumber > 2)) {
                        while (eq(_root.challengeRoom, _root.bossRoom) || eq(_root.challengeRoom, _root.treasureRoom) || eq(_root.challengeRoom, _root.shopRoom) || eq(_root.challengeRoom, _root.miniBossRoom) || !(_root.challengeRoom > 0)) {
                            // BUG OF THE ORIGINAL: The numbers go from 1 to the length instead of from 0: the first dead end is never
                            // taken, and the last number finds nothing. Effect: The first dead end of a floor never becomes a special room.
                            _root.challengeRoom = $.deadEnds?.[settings.questionableFixes ? random($.deadEnds?.length) : random($.deadEnds?.length) + 1];
                        }
                        $.tmp1++;
                    }
                    if ($.deadEnds?.length > $.tmp1 && !(_root.coins < 5) && _root.floorNumber % 2 == 0) {
                        while (eq(_root.arcadeRoom, _root.bossRoom) || eq(_root.arcadeRoom, _root.treasureRoom) || eq(_root.arcadeRoom, _root.shopRoom) || eq(_root.arcadeRoom, _root.miniBossRoom) || eq(_root.arcadeRoom, _root.challengeRoom) || !(_root.arcadeRoom > 0)) {
                            // BUG OF THE ORIGINAL: The numbers go from 1 to the length instead of from 0: the first dead end is never
                            // taken, and the last number finds nothing. Effect: The first dead end of a floor never becomes a special room.
                            _root.arcadeRoom = $.deadEnds?.[settings.questionableFixes ? random($.deadEnds?.length) : random($.deadEnds?.length) + 1];
                        }
                        $.tmp1++;
                    }
                } else {
                    _root.roomLayouts = [];
                    _root.roomCount = 0;
                }
                if (_root.floorNumber > 6) {
                    _root.treasureRoom = undefined;
                    _root.shopRoom = undefined;
                }
            }
            _root.secretRoom = undefined;
            for ($.index = 0; $.index < 10000; $.index++) {
                $.tmp1 = random(_root.roomLayouts?.length);
                if (!_root.roomLayouts?.[$.tmp1]) {
                    $.tmp2 = 0;
                    if (_root.roomLayouts?.[$.tmp1 + 1]) {
                        $.tmp2++;
                    }
                    if (_root.roomLayouts?.[$.tmp1 - 1]) {
                        $.tmp2++;
                    }
                    if (_root.roomLayouts?.[$.tmp1 + 10]) {
                        $.tmp2++;
                    }
                    if (_root.roomLayouts?.[$.tmp1 - 10]) {
                        $.tmp2++;
                    }
                    if ($.tmp2 > 2 || $.tmp2 == 2 && $.index > 1000) {
                        $.index += 100000;
                        safe(_root.roomLayouts)[$.tmp1] = "hide" + random(5);
                        _root.secretRoom = $.tmp1;
                    }
                }
            }
            if (!($.generationAttempts < 999)) {
                _root.showsFloorCutscene = true;
                $.leaveRoom();
                _root.gotoAndStop("reset");
                if (gone($)) return;
            }
            $.tmp13 = Math.min($.layoutRanges?.length - 2, _root.floorNumber * 2 - 2);
            for ($.index of keys(_root.roomLayouts)) {
                if (_root.roomLayouts?.[$.index] > 0) {
                    safe(_root.roomLayouts)[$.index] = random($.layoutRanges?.[$.tmp13 + 1] - $.layoutRanges?.[$.tmp13]) + $.layoutRanges?.[$.tmp13] + 2;
                    safe(_root.tintedRocks)[$.index] = random(115) + 65;
                }
            }
            $.tmp1 = "b" + Math.min(8, _root.floorNumber) + "-" + random(5);
            _root.bossNumber = _root.floorNumber;
            _root.isHorsemanFloor = false;
            _root.altBossForm = false;
            if (_root.floorNumber != 6 && _root.floorNumber != 8) {
                if (_root.floorNumber > 8) {
                    _root.floorNumber = 9;
                    _root.bossNumber = Boss.Satan;
                    $.tmp1 = "stan";
                } else if (_root.isHorsemanAvailable && random(5) == 0) {
                    _root.isHorsemanFloor = true;
                    _root.isHorsemanAvailable = false;
                    $.tmp1 = Math.round(_root.floorNumber / 2);
                    _root.bossNumber = $.tmp1 + 8;
                    if (random(10) == 0) {
                        $.tmp1 = 5;
                        _root.bossNumber = Boss.HeadlessHorseman;
                    }
                    $.tmp1 = "h" + $.tmp1;
                } else if (_root.fallenState == 1 && random(10) == 0) {
                    _root.fallenState = 2;
                    _root.bossNumber = Boss.TheFallen;
                    $.tmp1 = "demon";
                } else if (_root.isDukeGroupAvailable && random(5) == 0) {
                    _root.isDukeGroupAvailable = false;
                    $.tmp1 = Math.round(_root.floorNumber / 2);
                    _root.bossNumber = $.tmp1 + 12;
                    $.tmp1 = "a" + $.tmp1 + "-" + random(3);
                } else if (_root.isGeminiGroupAvailable && random(4) == 0) {
                    _root.isGeminiGroupAvailable = false;
                    $.tmp1 = Math.round(_root.floorNumber / 2) + 4;
                    _root.bossNumber = $.tmp1 + 12;
                    $.tmp1 = "a" + $.tmp1 + "-" + random(3);
                } else if (_root.areBossesSwapped) {
                    $.tmp1 = _root.swappedBoss;
                    _root.bossNumber = $.tmp1;
                    $.tmp1 = "b" + Math.min(8, $.tmp1) + "-" + random(5);
                } else {
                    _root.bossNumber = _root.floorNumber;
                }
            }
            if (random(2) == 0) {
                if (_root.bossNumber == Boss.Gemini && _root.unlocks?.[Unlock.SomethingFromTheFuture] || _root.bossNumber == Boss.Chub && _root.unlocks?.[Unlock.SomethingCute] || _root.bossNumber == Boss.MonstroII && _root.unlocks?.[Unlock.SomethingSticky]) {
                    _root.altBossForm = true;
                    switch (_root.bossNumber) {
                        case Boss.Gemini:
                            _root.bossNumber = Boss.Steven;
                            break;
                        case Boss.Chub:
                            _root.bossNumber = Boss.CHAD;
                            break;
                        case Boss.MonstroII:
                            _root.bossNumber = Boss.Gish;
                    }
                }
            }
            _root.swappedBoss = _root.floorNumber;
            safe(_root.roomLayouts)[35] = 2;
            safe(_root.roomLayouts)[166] = "satan";
            if (!_root.krampusFloor && either(random(10) == 0, random(3) == 0 && _root.devilDealCount > 0)) {
                safe(_root.roomLayouts)[166] = "krampus";
                _root.krampusFloor = _root.floorNumber;
            }
            if (_root.floorNumber == 8) {
                safe(_root.roomLayouts)[166] = "satan1";
            }
            if (_root.floorNumber < 9) {
                safe(_root.roomLayouts)[169] = "error" + random(4);
            }
            safe(_root.roomLayouts)[_root.bossRoom] = $.tmp1;
            safe(_root.roomLayouts)[_root.shopRoom] = "shop" + (random(6) + 1) * 1;
            safe(_root.roomLayouts)[_root.treasureRoom] = "t" + random(6);
            $.tmp1 = random(_root.miniBossesLeft?.length);
            safe(_root.roomLayouts)[_root.miniBossRoom] = "min" + _root.miniBossesLeft?.[$.tmp1];
            safe(_root.roomLayouts)[_root.arcadeRoom] = "gam" + random(6);
            safe(_root.roomLayouts)[_root.challengeRoom] = "cha" + random(6);
            if (_root.floorNumber > 3 && _root.miniBossRoom == undefined) {
                if (_root.floorNumber > 4) {
                    if (random(3) == 0 && _root.floorNumber - 1 > _root.lastGreedFloor) {
                        safe(_root.roomLayouts)[_root.secretRoom] = "min4";
                        _root.miniBossRoom = _root.secretRoom;
                    }
                }
                if (_root.roomLayouts?.[_root.secretRoom] == "min4") {
                    _root.lastGreedFloor = _root.floorNumber;
                }
                if (random(6 - Math.min(_root.floorNumber, 5)) == 0 && _root.floorNumber - 1 > _root.lastGreedFloor) {
                    _root.miniBossRoom = _root.shopRoom;
                    safe(_root.roomLayouts)[_root.shopRoom] = "min4";
                    _root.lastGreedFloor = _root.floorNumber;
                }
            }
            _root.miniBossesLeft?.splice?.($.tmp1, 1);
        }
        _root.fightMusic = false;
        if (!_root.visitedRooms?.[_root.currentRoom]) {
            if (eq(_root.currentRoom, _root.treasureRoom)) {
                _root.jingle = _root.playSound("treasure room enter.mp", 100);
            } else if (eq(_root.currentRoom, _root.bossRoom)) {
                _root.playSound("castleportcullis.wav", 100);
            } else if (eq(_root.currentRoom, _root.challengeRoom)) {
                _root.jingle = _root.playSound("weapon room.mp", 100);
            } else if (_root.currentRoom == RoomCell.DevilOrAngel) {
                if (eq(_root.krampusFloor, _root.floorNumber)) {
                    _root.bossMusic = true;
                    _root.playSound("bossintro.mp3");
                } else {
                    _root.jingle = _root.playSound("Satan find.mp", 100);
                }
            } else if (eq(_root.currentRoom, _root.miniBossRoom)) {
                _root.jingle = _root.playSound("miniboss.mp", 100);
                _root.fightMusic = true;
                _root.musicFadesOut = true;
            }
        }
        $.wasVisited = _root.visitedRooms?.[_root.currentRoom];
        safe(_root.visitedRooms)[_root.currentRoom] = true;
        if (eq(_root.currentRoom, _root.secretRoom)) {
            $.revealSecretRoom?.();
        }
        if (eq(_root.currentRoom, _root.miniBossRoom)) {
            _root.miniBossRoomSeen = true;
        }
        if (eq(_root.currentRoom, _root.arcadeRoom)) {
            _root.arcadeRoomSeen = true;
            _root.arcadeUnlocked = true;
            if (!_root.arcadeCounted) {
                _root.arcadeCounted = true;
                safe(_root.saveFile?.data).gams++;
                if (_root.saveFile?.data?.gams > 10) {
                    safe(_root.unlocks)[Unlock.Gamekid] = true;
                }
            }
        }
        safe(_root.seenRooms)[_root.currentRoom] = true;
        $.doors = [$.leftDoor, $.bottomDoor, $.rightDoor, $.topDoor];
        $.aux1 = _root.currentRoom;
        if ($.aux1 % 10 < 9) {
            safe($.doors?.[2]).targetRoom = $.aux1 + 1;
        }
        if ($.aux1 % 10 > 1) {
            safe($.doors?.[0]).targetRoom = $.aux1 - 1;
        }
        if ($.aux1 < 70) {
            safe($.doors?.[1]).targetRoom = $.aux1 + 10;
        }
        if ($.aux1 > 10) {
            safe($.doors?.[3]).targetRoom = $.aux1 - 10;
        }
        for ($.index of keys($.doors)) {
            $.current = $.doors?.[$.index];
            $.current?.swapDepths?.(int(291 + $.index));
            if ($.current?.targetRoom > -1 && _root.roomLayouts?.[$.current?.targetRoom] != 0) {
            } else {
                safe($.current)._visible = false;
            }
        }
        $.gridColumns = 16;
        $.tileSize = 40;
        $.halfTileSize = $.tileSize / 2;
        $.tmp1 = _root.roomLayouts?.[_root.currentRoom];
        if ($.tmp1 == 2) {
            $.gotoAndStop(2);
        } else if ($.tmp1 * 1 > 1) {
            $.gotoAndStop("levs" + Math.round(_root.floorNumber / 2));
            $.roomLayout?.gotoAndStop?.($.tmp1 - 2);
        } else {
            $.gotoAndStop("levs6");
            $.roomLayout?.gotoAndStop?.($.tmp1);
            $.roomLayout?.shop?.swapDepths?.(33901);
            $.hasSpecialLayout = true;
        }
        $.isErrorRoom = false;
        if (eq(_root.currentRoom, _root.challengeRoom)) {
            $.tmp1 = 19;
        } else if (eq(_root.currentRoom, _root.arcadeRoom)) {
            $.tmp1 = 15;
        } else if (_root.currentRoom == RoomCell.DevilOrAngel) {
            $.isDevilRoom = true;
            _root.devilRoomState = 2;
            if (!(_root.exitDoor > -1)) {
                _root.exitDoor = random(4);
            }
            $.tmp1 = 19;
        } else if (_root.currentRoom == RoomCell.Error) {
            $.isErrorRoom = true;
            $.tmp1 = 40;
        } else if (_root.floorNumber > 8) {
            $.tmp1 = 45;
        } else {
            $.tmp1 = 1 + Math.round(_root.floorNumber / 2 - 1) * 3;
        }
        if (eq(_root.shopRoom, _root.currentRoom)) {
            $.tmp1 = 2;
        } else if (eq(_root.bossRoom, _root.currentRoom)) {
            $.tmp1 += 2;
        } else if (eq(_root.secretRoom, _root.currentRoom)) {
            $.tmp1 = 20;
        }
        $.tmp2 = $.tmp1;
        if (_root.currentRoom == RoomCell.Start && !$.isDevilRoom && _root.floorNumber == 1) {
            $.tmp2 = 50;
        }
        $.background?.topWall?.gotoAndStop?.($.tmp1);
        $.background?.leftWall?.gotoAndStop?.($.tmp1);
        $.background?.rightWall?.gotoAndStop?.($.tmp1);
        $.background?.bottomWall?.gotoAndStop?.($.tmp1);
        $.background?.floorPicture?.gotoAndStop?.($.tmp2);
        $.vectorX = Math.round(($.roomBitmapWidth - $.gridLeft) / $.gridCellSize + 1.5);
        $.vectorY = Math.round(($.roomBitmapHeight - $.gridTop) / $.gridCellSize + 1.5);
        $.collisionColumns = $.vectorX;
        $.collisionRows = $.vectorY;
        $.vectorX *= $.gridCellCapacity;
        $.thingGrid = new flash.display.BitmapData($.vectorX, $.vectorY, false, 0);
        $.playerSideGrid = new flash.display.BitmapData($.vectorX, $.vectorY, false, 0);
        $.testedPairs = new flash.display.BitmapData(300, 300, false, 0);
        _root.g?.gotoAndPlay?.(60);
        $.profileStarts = [];
        $.sectionTimes = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        $.thingsCreated = 0;
        $.things = [];
        if (!(_root.floorNumber < 5)) {
            $.healthFactor = 1.25;
        } else {
            $.healthFactor = 1;
        }
        $.aux1 = 13;
        $.aux2 = 60 + 15 * _root.floorNumber;
        $.aux2 /= $.healthFactor;
        $.degreesToRadians = 0.017453292519943295;
        $.thirtyDegrees = 0.5235987755982988;
        $.aux3 = 17;
        $.radii = [5, 10, 8, $.aux1, 16, 12, 0, $.aux1, $.aux1, 5, $.aux1, $.aux1, $.aux1, $.aux3, $.aux3, $.aux1, $.aux1, $.aux1, $.aux3, 20, 40, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, 50, 0, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, 35, $.aux1, 35, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, $.aux1, 25, 25, 25, 25, 35, 27, 20, 0, 40, 25, $.aux1, 40, 30, 20, $.aux1, 35, $.aux1, $.aux1, 20, 20, 16, 55];
        $.massByKind = [0, 5, 8 + _root.itemCounts?.[Item.MaxsHead] * 30, 0, 6, 3, 0, 6, 6, 8, 5, 3, 3, 3, 4, 10, 6, 6, 3, 50, 50, 7, 7, 7, 10, 7, 7, 15, 20, 10, 10, 10, 10, 1, 10, 10, 70, 1, 10, 10, 10, 10, 20, 50, 15, 70, 30, 30, 30, 30, 30, 30, 30, 10, 10, 10, 30, 30, 10, 10, 10, 7, 30, 30, 30, 30, 30, 30, 40, 20, 0, 40, 30, 20, 30, 20, 10, 3, 100, 20, 3, 50, 30, 30, 100];
        $.healthByKind = [0, 10, 0, 0, 0, 0, 0, 0, 0, 10, 10, 10, 10, 3, 8, 15, 13, 13, 5, 22, 250, 15, 20, 20, 33, 20, 20, 15, 350, 10, 20, 10, 20, 0, 25, 25, 700, 0, 25, 25, 25, 20, 20, 550, 100, 530, $.aux2, $.aux2, $.aux2 * 1.6, $.aux2, $.aux2, $.aux2 * 0.5, $.aux2, 20, 20, 25, 30, 40, 35, 20, 20, 10, 300, 240, 280, 400, 450, 110, 450, 350, 0, 60, 15, 8, 190, 75, 30, 12, 950, 140, 10, $.aux2 * 3, $.aux2 * 2, 100, 600];
        $.outlineStepByKind = [1.5707963267948966, 0.15707963267948966, $.thirtyDegrees * 5, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees * 2, 0, 0, 0, $.thirtyDegrees * 5, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, 0, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, 0, 0, 0, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, $.thirtyDegrees, 0, $.thirtyDegrees, 0, 0, 0, 0, 0];
        safe($.outlineStepByKind)[Kind.FlamingHopper] = 0;
        safe($.healthByKind)[Kind.MonstroII] *= 1.15;
        safe($.healthByKind)[Kind.Membrain] *= 1.55;
        safe($.healthByKind)[Kind.Mom] *= 1.22;
        safe($.healthByKind)[Kind.Gurdy] *= 0.85;
        if (_root.unlocks?.[Unlock.ItLives]) {
            safe($.healthByKind)[Kind.MomsHeart] *= 1.25;
        }
        for ($.index of keys($.hops)) {
            safe($.healthByKind)[$.index] *= $.healthFactor;
        }
        $.wb = [];
        safe($.radii)[Kind.Sucker] = $.aux3;
        safe($.radii)[Kind.Moter] = $.aux3;
        $.edgePointsX = [];
        $.edgePointsY = [];
        for ($.index of keys($.outlineStepByKind)) {
            $.aux1 = $.outlineStepByKind?.[$.index];
            $.reach = $.radii?.[$.index];
            if ($.index == 14 || $.index == 13) {
                $.reach = 5;
            }
            if ($.aux1 > 0) {
                safe($.edgePointsX)[$.index] = [];
                safe($.edgePointsY)[$.index] = [];
                for ($.k = 0; $.k < 6.283185307179586; $.k += $.aux1) {
                    safe($.edgePointsX?.[$.index])[$.edgePointsX?.[$.index]?.length] = Math.sin($.k) * $.reach;
                    safe($.edgePointsY?.[$.index])[$.edgePointsY?.[$.index]?.length] = Math.cos($.k) * $.reach;
                }
            }
        }
        safe($.radii)[Kind.Chub] = 18;
        $.takesFromShopPool = random(2) == 0;
        $.shopGoodsLeft = [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];
        $.goodsWithoutItem = 0;
        $.effectsCreated = 0;
        $.effects = [];
        $.createEmptyMovieClip("blorz", 297);
        $.invulnerableUntil = 0;
        $.unhurtInRoom = true;
        $.shadowStamp = new flash.display.BitmapData(40, 40, true, 13421772);
        $.aux3 = 1;
        $.aux2 = 20;
        $.aux1?.scale?.($.aux3, $.aux3);
        $.aux1?.translate?.($.aux2, $.aux2);
        $.shadowStamp?.draw?.($.shadowClip, $.aux1);
        $.tmp1 = 75;
        $.current = $.createEmptyMovieClip("bggg", 290);
        $.backgroundBitmap = new flash.display.BitmapData($.roomBitmapWidth, $.roomBitmapHeight - $.tmp1, true, 0);
        $.current?.attachBitmap?.($.backgroundBitmap, 1);
        safe($.current)._yscale = safe($.current)._xscale = 100 / $.bitmapScale;
        safe($.current)._y = $.tmp1;
        $.current = $.createEmptyMovieClip("splala", 296);
        $.stainBitmap = new flash.display.BitmapData($.roomBitmapWidth, $.roomBitmapHeight, true, 0);
        $.current?.attachBitmap?.($.stainBitmap, 1);
        safe($.current)._yscale = safe($.current)._xscale = 100 / $.bitmapScale;
        safe($.current)._alpha = 70;
        $.current = $.createEmptyMovieClip("guta", 298);
        $.gibsBitmap = new flash.display.BitmapData($.roomBitmapWidth, $.roomBitmapHeight, true, 0);
        $.current?.attachBitmap?.($.gibsBitmap, 1);
        safe($.current)._yscale = safe($.current)._xscale = 100 / $.bitmapScale;
        $.shadowPoint = new flash.geom.Point(0, 0);
        // BUG OF THE ORIGINAL: The map is drawn before `loadroomups` has loaded the items of the room, so it does not know The Compass, the
        // Treasure Map and what The Sun has shown. The Eternal Edition draws it once more behind that. Effect: With one of them the small
        // map loses rooms and pictures for two frames whenever Isaac goes into another room, moves aside and is put together again.
        $.drawMinimap();
        $.skin = _root.playerSkin;
        $.loadRoomItems();
        // Repair of mistake 112 in ORIGINAL-BUGS.md.
        if (settings.fixBugs) {
            $.drawMinimap();
        }
        if (!($.tileValues?.length > 1)) {
            $.tileValues = new Array(200);
        }
        $.chargeFlashTimer = 0;
        $.lastItemSoundFrame = -30;
        if (!(_root.playerStartX > 0) || _root.isNewRun) {
            _root.playerStartX = 320;
            _root.playerEntryY = 400;
        }
        $.player = $.createThing(_root.playerStartX, _root.playerEntryY, 0, 0, 0, 0, Kind.Player);
        if (_root.playGetUp) {
            _root.playGetUp = false;
            $.player?.sprite?.gotoAndStop?.(5);
        }
        if (_root.arriveByTeleport) {
            _root.arriveByTeleport = false;
            $.player?.sprite?.gotoAndStop?.(8);
        }
        safe($.player).maxHp = _root.playerMaxHp;
        safe($.player).hp = _root.playerHp;
        Mouse.removeListener();
        if ($.mouseListener == undefined) {
            $.mouseListener = new Object();
            /** Notes that the mouse button is held. */
        safe($.mouseListener).onMouseDown = function onMouseDown() {
            $.isMouseDown = true;
        };
            /** Notes that the mouse button is released. */
        safe($.mouseListener).onMouseUp = function onMouseUp() {
            $.isMouseDown = false;
        };
        }
        Mouse.addListener($.mouseListener);
        $.isRunning = true;
        _root.pinfo = 2;
        $.roomFrame = 0;
        safe($.player).fire = 0;
        safe($.player).familiarFireDelay = 0;
        $.axenf = $.ayenf = 0;
        $.tearEyeSide = 1;
        safe(_root.hud?.st1)._visible = safe(_root.subtitle)._visible = false;
        $.slideStartX = $.slideStartY = 0;
        $.tmp1 = 440;
        switch (_root.exitDoor * 1) {
            case 0:
                $.slideStartX = -640;
                break;
            case 2:
                $.slideStartX = 640;
                break;
            case 1:
                $.slideStartY = $.tmp1;
                break;
            case 3:
                $.slideStartY = -$.tmp1;
        }
        $._x = $.slideStartX;
        $._y = $.slideStartY;
        $.enemyCount = 1;
        $.cellsBetweenPits = [];
        $.otherBlastedCells = [];
        $.gibLoad = 0;
        if (_root.debugText != undefined) {
            $.debugMessage = _root.debugText;
        }
        $.gameOverTimer = 0;
        $.framesSinceClear = 9;
        $.roomsToCharge = [0, 6, 3, 6, 1, 2, 1, 3, 0, 3, 3, 0, 2, 4, 0, 3, 2, 3, 3, 0, 0, 0, 0, 0, 0, 3, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 6, 0, 0, 0, 0, 6, 6, 6, 3, 0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 4, 0, 0, 0, 0, 6, 0, 0, 3, 0, 6, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 0, 0, 0, 0, 0, 4];
        $.lastFrameTime = getTimer();
        $.averageFps = 35;
        $.wtfpsh = true;
        $.qualityRaiseTimer = 60;
        safe(_root.minimapClip)._visible = true;
        safe(_root.hud)._visible = true;
        if (eq(_root.shopRoom, _root.currentRoom)) {
            _root.shopUnlocked = true;
        }
        if (eq(_root.treasureRoom, _root.currentRoom)) {
            _root.treasureUnlocked = true;
        }
        $.shootingFamiliarCount = 0;
        $.haloFlyCount = 0;
        $.chubSegments = $.scolexSegments = $.momParts = [];
        $.maxBossCount = 0;
        if (eq(_root.currentRoom, _root.bossRoom)) {
            $.bossVariant = _root.altBossForm;
            if (_root.floorNumber == 8 || _root.floorNumber == 6 && !_root.unlocks?.[Unlock.Judas]) {
                _root.unlockWindow?.gotoAndStop?.(1);
                safe(_root.unlockWindow).isUnlockShown = true;
            }
        }
        $.orbitalCount = 0;
        $.isNextBombReady = true;
        $.hasEmotionSound = true;
        $.guardianAngelCount = $.foreverAloneCount = $.distantAdmirationCount = 0;
        $.demonForm = $.unicornTimer = $.shieldTimer = -1;
        $.facingDirection = 1;
        $.idleMoveXFrame = $.idleMoveYFrame = 0;
        if (_root.wasCharging) {
            safe($.player).fire = -10;
            $.chargeStartFrame = -20;
        }
        $.lowestItemCharge = _root.itemCharge;
        $.unusedChargeDelay = 0;
        $.challengeTimer = 0;
        $.previousArmor = $.previousHp = 0;
        $.soulHeartFlashTimer = $.heartFlashTimer = 0;
        if (_root.itemCounts?.[Item.WhoreOfBabylon] && $.player?.hp < 1) {
            safe($.player)._visible = false;
        }
    },
};
