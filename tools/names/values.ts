// Numbers with a meaning. The generated code gets them from src/game/values.ts.
interface Enumeration { about: string; members: Record<string, number> }

export const enums: Record<string, Enumeration> = {
    Kind: {
        about: "What a thing in `$.things` is. The names of the enemies are proved by the markers in the plans of the rooms " +
            "and by the pictures `b10` and so on. In calls of createThing the fraction is the form of the thing: 5.02 is a " +
            "coin, 26.2 the third kind of maw. The game has no name for 17, a red clot with a bone.",
        members: {
            Player: 1, Tear: 2, Familiar: 3, Bomb: 4, GasCloud: 4.5, Pickup: 5, HeartPickup: 5.01, CoinPickup: 5.02, KeyPickup: 5.03,
            BombPickup: 5.04, ChestPickup: 5.05, GoldenChestPickup: 5.06, PocketPickup: 5.07, MachineOrBeggar: 5.08, Trapdoor: 5.09,
            ItemPickup: 5.1, ShopItem: 5.15, CardPickup: 5.3, BloodBank: 5.31, Beggar: 5.32, ShellGame: 5.33, EndChest: 5.34,
            TrinketPickup: 5.35, DevilBeggar: 5.37, FortuneTeller: 5.38, Rubble: 7, Gib: 8, EnemyShot: 9, Gaper: 10, Gusher: 11,
            Horf: 12, Fly: 13, Pooter: 14, Clotty: 15, Mulligan: 16, Unnamed17: 17, AttackFly: 18, LarryJr: 19, Monstro: 20, Maggot: 21, Hive: 22,
            Charger: 23, Globin: 24, BoomFly: 25, Maw: 26, HangingMaw: 26.5, Host: 27, Chub: 28, Hopper: 29, Boil: 30, Spitty: 31,
            Brain: 32, Puddle: 33, HolyPuddle: 33.1, Leaper: 34, MrMaw: 35, Gurdy: 36, Crosshair: 37, Baby: 38, Vis: 39, Guts: 40,
            Knight: 41, StoneGrimace: 42, MonstroII: 43, Poky: 44, Mom: 45, Sloth: 46, Lust: 47, Wrath: 48, Gluttony: 49, Greed: 50,
            Envy: 51, Pride: 52, Dople: 53, FlamingHopper: 54, Leech: 55, Lump: 56, Membrain: 57, ParaBite: 58, Fred: 59, Eye: 60,
            Sucker: 61, Scolex: 62, Famine: 63, Pestilence: 64, War: 65, Death: 66, DukeOfFlies: 67, Peep: 68, Loki: 69, Fistula: 71,
            FistulaMedium: 72, FistulaSmall: 73, Blastocyst: 74, BlastocystMedium: 75, BlastocystSmall: 76, Embryo: 77, MomsHeart: 78,
            Gemini: 79, Moter: 80, TheFallen: 81, HeadlessHorseman: 82, HorsemanHead: 83, Satan: 84, Spider: 85, Keeper: 86, Gurgle: 87,
            WalkingBoil: 88, Buttlicker: 89, Hanger: 90, Swarmer: 91, Heart: 92, Mask: 93, BigSpider: 94, EternalFly: 96,
            MaskOfInfamy: 97, HeartOfInfamy: 98, GurdyJr: 99, Widow: 100, DaddyLongLegs: 101, IsaacBoss: 102, HookWorm: 222,
        },
    },
    Item: {
        about: "Items by their number in the collection, with the names that the game shows (`_root.itemNames`).",
        members: {
            TheSadOnion: 1, TheInnerEye: 2, SpoonBender: 3, MaxsHead: 4, MyReflection: 5, NumberOne: 6, BloodOfTheMartyr: 7,
            BrotherBobby: 8, Skatole: 9, HaloOfFlies: 10, OneUp: 11, MagicMushroom: 12, TheVirus: 13, RoidRage: 14, LessThanThree: 15,
            RawLiver: 16, SkeletonKey: 17, ADollar: 18, Boom: 19, Transcendence: 20, TheCompass: 21, Lunch: 22, Dinner: 23, Dessert: 24,
            Breakfast: 25, RottenMeat: 26, WoodenSpoon: 27, TheBelt: 28, MomsUnderwear: 29, MomsHeels: 30, MomsLipstick: 31,
            WireCoatHanger: 32, TheBible: 33, TheBookOfBelial: 34, TheNecronomicon: 35, ThePoop: 36, MrBoom: 37, TammysHead: 38,
            MomsBra: 39, Kamikaze: 40, MomsPad: 41, BobsRottenHead: 42, PillsHere: 43, Teleport: 44, YumHeart: 45, LuckyFoot: 46,
            DoctorsRemote: 47, CupidsArrow: 48, ShoopDaWhoop: 49, Steven: 50, Pentagram: 51, DrFetus: 52, Magneto: 53, TreasureMap: 54,
            MomsEye: 55, LemonMishap: 56, DistantAdmiration: 57, BookOfShadows: 58, WiggleWorm: 59, TheLadder: 60, TarotCard: 61,
            CharmOfTheVampire: 62, TheBattery: 63, SteamSale: 64, AnarchistCookbook: 65, TheHourglass: 66, SisterMaggy: 67,
            Technology: 68, ChocolateMilk: 69, GrowthHormones: 70, MiniMush: 71, Rosary: 72, CubeOfMeat: 73, AQuarter: 74, PHD: 75,
            XrayVision: 76, MyLittleUnicorn: 77, BookOfRevelations: 78, TheMark: 79, ThePact: 80, DeadCat: 81, LordOfThePit: 82,
            TheNail: 83, WeNeedToGoDeeper: 84, DeckOfCards: 85, MonstrosTooth: 86, LokisHorns: 87, LilChubby: 88, SpiderBite: 89,
            TheSmallRock: 90, SpelunkerHat: 91, SuperBandage: 92, TheGamekid: 93, SackOfPennies: 94, RoboBaby: 95, LittleChad: 96,
            TheBookOfSin: 97, TheRelic: 98, LittleGish: 99, LittleSteve: 100, TheHalo: 101, MomsBottleOfPills: 102, TheCommonCold: 103,
            TheParasite: 104, TheDice: 105, MrMega: 106, ThePinkingShears: 107, TheWafer: 108, MoneyEqualsPower: 109, MomsContacts: 110,
            TheBean: 111, GuardianAngel: 112, DemonBaby: 113, MomsKnife: 114, OuijaBoard: 115, NineVolt: 116, DeadBird: 117,
            Brimstone: 118, BloodBag: 119, OddMushroomSmall: 120, OddMushroomLarge: 121, WhoreOfBabylon: 122, MonsterManuel: 123,
            DeadSeaScrolls: 124, BobbyBomb: 125, RazorBlade: 126, ForgetMeNow: 127, ForeverAlone: 128, BucketOfLard: 129, APony: 130,
            BombBag: 131, ALumpOfCoal: 132, GuppysPaw: 133, GuppysTail: 134, IVBag: 135, BestFriend: 136, RemoteDetonator: 137,
            Stigmata: 138, MomsPurse: 139, BobsCurse: 140, PageantBoy: 141, Scapular: 142, SpeedBall: 143, BumFriend: 144,
            GuppysHead: 145, PrayerCard: 146, NotchedAxe: 147, Infestation: 148, Ipecac: 149, ToughLove: 150, TheMulligan: 151,
            Technology2: 152, MutantSpider: 153, ChemicalPeel: 154, ThePeeper: 155, Habit: 156, BloodyLust: 157, CrystalBall: 158,
            SpiritOfTheNight: 159, CrackTheSky: 160, Ankh: 161, CelticCross: 162, GhostBaby: 163, TheCandle: 164, CatONineTails: 165,
            D20: 166, HarlequinBaby: 167, EpicFetus: 168, Polyphemus: 169, DaddyLonglegs: 170, SpiderButt: 171, SacrificialDagger: 172,
            Mitre: 173, RainbowBaby: 174, DadsKey: 175, StemCells: 176, PortableSlot: 177, HolyWater: 178, Fate: 179, TheBlackBean: 180,
            WhitePony: 181, SacredHeart: 182, ToothPicks: 183, HolyGrail: 184, DeadDove: 185, BloodRights: 186, GuppysHairball: 187,
            Abel: 188, SMBSuperFan: 189, Pyro: 190, ThreeDollarBill: 191, TelepathyForDummies: 192, Meat: 193, Magic8Ball: 194,
            MomsCoinPurse: 195, Squeezy: 196, JesusJuice: 197, Box: 198,
        },
    },
    ActiveItem: {
        about: "The item for SPACE has a number of its own, see getActiveItemOffset.",
        members: {
            TheBible: 1, TheBookOfBelial: 2, TheNecronomicon: 3, ThePoop: 4, MrBoom: 5, TammysHead: 6, MomsBra: 7, Kamikaze: 8,
            MomsPad: 9, BobsRottenHead: 10, PillsHere: 11, Teleport: 12, YumHeart: 13, DoctorsRemote: 15, LemonMishap: 16,
            ShoopDaWhoop: 17, BookOfShadows: 18, AnarchistCookbook: 25, TheHourglass: 26, MyLittleUnicorn: 37, BookOfRevelations: 38,
            TheNail: 43, WeNeedToGoDeeper: 44, DeckOfCards: 45, MonstrosTooth: 46, TheGamekid: 53, TheBookOfSin: 57,
            MomsBottleOfPills: 62, TheDice: 65, ThePinkingShears: 67, TheBean: 71, MonsterManuel: 83, DeadSeaScrolls: 84, RazorBlade: 86,
            ForgetMeNow: 87, APony: 90, GuppysPaw: 93, IVBag: 95, BestFriend: 96, RemoteDetonator: 97, GuppysHead: 105, PrayerCard: 106,
            NotchedAxe: 107, CrystalBall: 118, CrackTheSky: 120, TheCandle: 124, D20: 126, SpiderButt: 131, DadsKey: 135,
            PortableSlot: 137, WhitePony: 141, BloodRights: 146, TelepathyForDummies: 152,
        },
    },
    Trinket: {
        about: "Trinkets, with the names from takePocketItem.",
        members: {
            FishHead: 29, PinkyEye: 30, PushPin: 31, LibertyCap: 32, UmbilicalCord: 33, ChildsHeart: 34, CurvedHorn: 35, RustedKey: 36,
            GoatHoof: 37, MomsPearl: 38, Cancer: 39, RedPatch: 40, MatchStick: 41, LuckyToe: 42, CursedSkull: 43, SafetyCap: 44,
            AceOfSpades: 45, IsaacsFork: 46, ThePolaroid: 47, AMissingPage: 48, BloodyPenny: 49, BurntPenny: 50, FlatPenny: 51,
            CounterfeitPenny: 52, Tick: 53, IsaacsHead: 54, MaggysFaith: 55, JudasTongue: 56, SoulOfBlueBaby: 57, SamsonsLock: 58,
            CainsEye: 59, EvesBirdFoot: 60, TheLeftHand: 61, GameSquid: 62,
        },
    },
    Card: {
        about: "Cards in the hand; 1 to 6 are pills. The names are from showCardName.",
        members: {
            WheelOfFortune: 7, TheDevil: 8, Death: 9, Strength: 10, TheFool: 11, TheMagician: 12, TheHermit: 13, TheMoon: 14,
            TheHangedMan: 15, Judgement: 16, TheChariot: 17, TheLovers: 18, TheWorld: 19, Justice: 20, Temperance: 21, TheEmperor: 22,
            TheTower: 23, TheHierophant: 24, TheHighPriestess: 25, TheEmpress: 26, TheSun: 27, TheStars: 28, TwoOfSpades: 70,
            TwoOfClubs: 71, TwoOfHearts: 72, TwoOfDiamonds: 73, TheJoker: 74,
        },
    },
    Boss: {
        about: "Bosses of the floors: the pictures with their names before the fight (clip 6218).",
        members: {
            Monstro: 1, LarryJr: 2, Chub: 3, Gurdy: 4, MonstroII: 5, Mom: 6, Scolex: 7, MomsHeart: 8, Famine: 9, Pestilence: 10, War: 11,
            Death: 12, DukeOfFlies: 13, Peep: 14, Loki: 15, Blastocyst: 16, Gemini: 17, Fistula: 18, Gish: 19, Steven: 20, CHAD: 21,
            HeadlessHorseman: 22, TheFallen: 23, Satan: 24, ItLives: 25, TheHollow: 26, CarrionQueen: 27, GurdyJr: 28, TheHusk: 29,
            TheBloat: 30, Lokii: 31, BlightedOvum: 32, Teratoma: 33, Widow: 34, MaskOfInfamy: 35, TheWretched: 36, Pin: 37, Conquest: 38,
            Isaac: 39, BlueBaby: 40, DaddyLongLegs: 41, Triachnid: 42,
        },
    },
    Character: {
        about: "Characters, the names are the ones on the page where they are chosen.",
        members: {
            Isaac: 0, Magdalene: 1, Cain: 2, Judas: 3, BlueBaby: 4, Eve: 5, Samson: 6,
        },
    },
    Unlock: {
        about: "What can be unlocked, by the pictures that tell about it (clip 1299). `_root.achievementNames` has 76 to 78 and 93 to 97 in another order.",
        members: {
            Magdalene: 1, Cain: 2, Judas: 3, TheWomb: 4, Harbingers: 5, CubeOfMeat: 6, BookOfRevelations: 7, Noose: 8, Nail: 9,
            Quarter: 10, FetusInAJar: 11, Poop: 12, RadioactiveSpider: 13, Spelunker: 14, YumHeart: 15, LuckyFoot: 16, BookOfBelial: 17,
            SmallRock: 18, MonstrosTooth: 19, LilChubby: 20, LokisHorns: 21, SomethingFromTheFuture: 22, SomethingCute: 23,
            SomethingSticky: 24, Bandage: 25, Cross: 26, BagOfPennies: 27, RoboBaby: 28, BookOfSins: 29, LittleGish: 30, LittleSteven: 31,
            LittleChad: 32, Gamekid: 33, Halo: 34, MrMega: 35, MomsPillBottle: 36, CommonCold: 37, TheD6: 38, PinkingShears: 39,
            Parasite: 40, BlueBaby: 41, EverythingIsTerrible: 42, Wafer: 43, MoneyIsPower: 44, ItLives: 45, Bean: 46, MomsContact: 47,
            Necronomicon: 48, BasementBoy: 49, SpelunkerBoy: 50, DarkBoy: 51, MamasBoy: 52, GoldenGod: 53, Eve: 54, MomsKnife: 55,
            DeadBird: 56, Curse: 57, Razor: 58, GuardianAngel: 59, BagOfBombs: 60, DemonBaby: 61, ForgetMeNow: 62, MonsterManuel: 63,
            GiftFromKrampus: 64, D20: 65, Crucifix: 66, Abel: 67, CurvedHorn: 68, SacrificialKnife: 69, RainbowBaby: 70, BloodLust: 71,
            BloodyPenny: 72, BloodRights: 73, Polaroid: 74, DadsKey: 75, Candle: 76, BurntPenny: 77, LuckyToe: 78, GuppysTail: 79,
            MegaFetus: 80, FishHead: 81, SuperFan: 82, SpiderButt: 83, CounterfeitCoin: 84, GuppysHairball: 85, EggSack: 86,
            ForgottenHorseman: 87, Samson: 88, SomethingIcky: 89, PlatinumGod: 90, IsaacsHead: 91, MaggysFaith: 92, JudasTongue: 93,
            BlueBabysSoul: 94, SamsonsLock: 95, CainsEye: 96, EvesBirdFoot: 97, LeftHand: 98, EternalMom: 99, EternalSatan: 100,
            EternalIsaac: 101, EternalHeart: 102, EternalBlueBaby: 103, EternalPersonalities: 104, EternalGod: 105, EternalAsIsaac: 106,
            EternalAsJudas: 107, EternalAsMagdalene: 108, EternalAsCain: 109, EternalAsEve: 110, EternalAsSamson: 111,
            EternalAsBlueBaby: 112, EternalLife: 113,
        },
    },
    Challenge: {
        about: "Challenges in the order of their page.",
        members: {
            DarkWasTheNight: 1, SevenYearsBadLuck: 2, LargeMarge: 3, NineDeaths: 4, LordOfTheFlies: 5, TheDoctorsRevenge: 6,
            Meat4Evar: 7, SpiderBoy: 8, IsaacWasGoodToday: 9, ThePurist: 10,
        },
    },
    RoomCell: {
        about: "Rooms with a fixed place in the plan of the floor, the others are column + 10 * row.",
        members: {
            Start: 35, DevilOrAngel: 166, Error: 169,
        },
    },
};

/**
 * Which properties and arguments hold these values, by their original names. `ups[]` are the indices of the list `ups`, `ittt[n]` the elements
 * of the list `ittt`.
 */
export const valuesOf: {
    all: Record<string, string>; root: Record<string, string>; game: Record<string, string>; other: Record<string, string>;
    arguments: Record<string, Record<number, string>>;
} = {
    all: {},
    root: {
        it: "ActiveItem", trix: "Trinket", atrix: "Trinket", pilc: "Card", bosss: "Boss", bosss2: "Boss", "bossk[]": "Boss",
        skiner: "Character", chala: "Challenge", lev: "RoomCell", lastl: "RoomCell", "locker[]": "Unlock", "ulocker[]": "Unlock",
        "ups[]": "Item", "ittt[n]": "Item", "ittt2[n]": "Item", "ittt3[n]": "Item", "ittt4[n]": "Item", "ittt5[n]": "Item",
        "ittt6[n]": "Item", "ittt7[n]": "Item", "ittt8[n]": "Item", "ittt9[n]": "Item", "ittt10[n]": "Item", "junxx[n]": "Trinket",
    },
    game: {
        "ups[]": "Item", "hps[]": "Kind", "masses[]": "Kind", "sizes[]": "Kind", "hard[]": "Kind",
    },
    other: {
        s: "Kind", sss: "Kind", it: "Item", skiner: "Character",
    },
    arguments: {
        "game.create": {6: "Kind", 7: "Kind"}, "game.ffmo": {6: "Kind"}, "game.spaw": {3: "Kind"}, "game.cspawn": {0: "Kind"},
        "game.breakdance": {0: "Kind"}, "game.atta": {0: "Kind"}, "game.trixx": {0: "Trinket"}, "game.itz": {0: "Item"},
        "game.itzz": {0: "Item"}, "game.omgz": {0: "Item"}, "game.itn": {0: "Item"}, "game.itn2": {0: "ActiveItem"},
        "game.tart": {0: "Card"},
    },
};
