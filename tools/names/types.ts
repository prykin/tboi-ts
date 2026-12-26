// The types of the variables. The converter makes the interfaces in src/game/types.ts out of them, and the compiler checks every use.
//
// They were proved in two ways that know nothing of each other: by following every value through the code, and by looking at the variables of
// all clips after every frame while the bot played eleven floors, all monsters and all things.
//
// Names are the new ones. A list of names stands under its type. The types of functions are in functions.ts.
interface Class { about: string; extends?: string; members?: string[]; variables: Record<string, string> }

/** The clips of src/game/clips.ts that belong to the menus. Of the others those that the room attaches by name are things, the rest pictures. */
const MENUS = [1300, 1422, 6840, 7064, 7160, 7272, 7287, 7706, 7712, 7717, 7720, 7727, 7738, 7741, 7745, 7749, 7758];
export const clipClass: Record<number, string> = Object.fromEntries(MENUS.map(id => [id, "Page"]));

/** Rarely needed: places in the generated code where the compiler has to be told more, as they are printed and as they shall be. */
export const casts: [string, string][] = [
    ["safe($.other).item = 199;", "(safe($.other) as Thing).item = 199;"],
    ["safe($.other).item = $.pickItem();", "(safe($.other) as Thing).item = $.pickItem();"],
    ["safe($.other).kind = Kind.Bomb;", "(safe($.other) as Thing).kind = Kind.Bomb;"],
    ["$.current?.h0;", "($.current as unknown as Page)?.h0;"],
    ["$.current?.[\"h\" + $.index as `h${number}`]", "($.current as unknown as Page)?.[\"h\" + $.index as `h${number}`]"],
    ["$.pickupsToDrop?.pop?.();", "$.pickupsToDrop?.pop?.()!;"],
    ["$.reflectedShots?.pop?.()", "$.reflectedShots?.pop?.()!"],
    // an older version gives nothing back
    ["$.addEternalFly?.(thing);", "$.addEternalFly?.(thing)!;"],
    // only in the older versions
    ["$.other = ($.current as unknown as Page)?.h0;", "$.other = ($.current as unknown as Page)?.h0 as unknown as Picture;"],
    ["$.other = ($.current as unknown as Page)?.[\"h\" + $.index as `h${number}`];", "$.other = ($.current as unknown as Page)?.[\"h\" + $.index as `h${number}`] as unknown as Picture;"],
    ["if (thing?.kind == Kind.EnemyShot || thing?.kind == Kind.Gib) {", "if ((thing as Thing)?.kind == Kind.EnemyShot || (thing as Thing)?.kind == Kind.Gib) {"],
    ["safe($.other).kind = Kind.GasCloud;", "(safe($.other) as Thing).kind = Kind.GasCloud;"],
    ["$.heartEnemies?.[$.current?.linked]", "$.heartEnemies?.[$.current?.linked as unknown as number]"],
];

/** Functions and variables without a value in some cases. Flash calculates with undefined all the same, the code gets a `!` there. */
export const maybeUndefined = ["getTile", "getDistanceWithin", "getAlignedDistance", "position", "duration"];

/** What is compared with a number, although it holds something else most of the time. The code gets a cast there. */
export const numbersInstead: Record<string, string> = {
    "$.current": "Thing | number",
    "thing?.pathGrid": "number[] | number"
};

/** Lists of numbers that get `true` in some places. Flash calculates with it as with 1. */
export const numberLists = ["itemCounts", "savedEnemyVariants", "webCells"];

/**
 * Lines that no type describes although they do what they shall: a part of the line as it is printed, the reason, and a part of the two lines
 * above it if the first one is not enough. The mistakes of the original are in bugs.ts.
 */
export const exceptions: [string, string, string?][] = [
    // superfluous in the original, without an effect
    ["$.higherThing?.kind == Kind.Greed || $.higherThing?.kind == Kind.Hanger", "Superfluous: a hanger never gets here, it is not in the list above."],
    ["$.higherThing?.kind == Kind.EnemyShot && $.higherThing?.dealsFullHeart", "Superfluous: a shot never gets here, it is not in the list above."],
    ["if ($.current?.kind == Kind.Greed) {", "Superfluous: Greed never gets here, the condition above leaves him out.", "$.other = $.shootShot(x, y, 0, velocityX, velocityY, 0, Kind.EnemyShot);"],
    ["if ($.current?.kind != Kind.Bomb) {", "Superfluous: always true, bombs are not in the list above."],
    ["$.higherThing?.item == Item.TelepathyForDummies || $.higherThing?.item == Item.PortableSlot", "Superfluous: the portable slot is in this condition twice."],
    ["if ($.higherThing?.kind != Kind.Loki) {", "Superfluous: always true, only pokies get here."],
    ["$.current?.trinketFamiliar == 2 && $.current?.trinketFamiliar != true", "Superfluous: the second comparison is always true after the first one."],
    ["_root.challengeNumber < 5) && _root.floorNumber != 7", "Superfluous: the last comparison is always true, this is floor 6."],
    // right, but the compiler can not know it
    ["if ($.current?.sprite?._currentframe == 1) {", "Right: playNextFrame has moved the playhead, the compiler does not know that.", "_currentframe == 5) { $.playNextFrame();"],
    ["if ($.current?.sprite?._currentframe == 1) {", "Right: playNextFrame has moved the playhead, the compiler does not know that.", "safe($.current).heightOffset = 0;"],
    ["if ($.current?.sprite?._currentframe == 1) {", "Right: playNextFrame has moved the playhead, the compiler does not know that.", "safe($.current).velocityX = safe($.current).velocityY = 0; safe($.current?.sprite)._y = 0;"],
    ["safe($.current?.linked).passesThroughEnemies = true;", "Right: the line above has set `linked`, the compiler does not know that.", "safe($.current).linked = $.createThing("],
    ["[thing?.enemyNumber] = safe(thing).isChampion = random(20) == 0;", "Right: the list holds numbers, and Flash calculates with true as with 1."],
    ["$.windowsVersion > 0", "Right: the version is a text such as \"6.1\", Flash compares it as a number."],
];

export const classes: Record<string, Class> = {
    Root: {
        about: "The main timeline: what lasts for a whole run, the menus and the sound.",
        extends: "MovieClip",
        members: [
            "get updatePreloader(): () => void",
            "set updatePreloader(value: (() => void) | undefined)",
        ],
        variables: {
            number: `
                altFloorOffset aux0 aux1 aux2 aux3 backgroundSeedA backgroundSeedB backgroundSeedC basicItemsFound bodyLook bombs
                bottomWallSeedA bottomWallSeedB bottomWallSeedC coins colorDepth coveredScene darkness devilDealCount eternalBudget
                eternalChallengeOffset eternalHeartsUsed fallenState floorNumber frameCount framesSinceSave gof hadDeadCat hairballSize
                headLook horsemenKilled hoveredItem itb itemsFound keys killsSinceVampHeal knifeAngle knifeCharge lastFadeTime
                lastGreedFloor lastResizeFrame leftWallSeedA leftWallSeedB leftWallSeedC loadedBytes loadedPercent luck menubeen
                musicLoopMargin musicLoopStart musicVolume peepEyeState pickupGiverCharge pinfo playerEntryY playerHp playerMaxHp
                playerSpeed playerStartX powerItemScore resolution rightWallSeedA rightWallSeedB rightWallSeedC roomCount savedBlueFlies
                screenWidth skippedTreasureRooms soulHearts soundCounter soundVolume superSecretRoomType swappedBoss tearDamage tearRange
                topWallSeedA topWallSeedB topWallSeedC totalBytes unlockDelay unusedPlayerSpeed weaponLook winCount`,
            boolean: `
                ambushMusicPlays arcadeCounted arcadeRoomSeen arcadeUnlocked arriveByTeleport beggarKilled canSkipCredits challengeDone
                counterfeitPennyDropped deathMusic fightMusic fullscreenKeyReleased gotChallengeItems gotSacrificeReward hadHeadlessHorseman
                hasAngelRoom hasDarknessCurse hasEternalHeart hasGoldenKey hasHolyForm hasLostCurse hasPickedBook hasSuperMiniBosses hiderr
                hiderr2 holdsNotchedAxe isBossRoomDiscovered isChallengeDiscovered isDoubleFloor isDukeGroupAvailable isFloorRevealed
                isGeminiGroupAvailable isGurdyJrGroupAvailable isHardMode isHealthFull isHorsemanAvailable isHorsemanFloor isLibrarySound
                isNewRun isRunFresh isSecondTreasureKnown isSecretRoomFound isShopDiscovered isStartItemPending isStartingGame
                isSuperSecretRoomFound isTreasureKnown isUnhurt isWindows libraryUnlocked miniBossRoomSeen musicFadesOut musicOff
                muteKeyReleased pass passParamsSeparately pillfirst playGetUp qualityKeyReleased runsWithoutShell saveNow
                secondTreasureUnlocked shopUnlocked showsFloorCutscene sizeKeyReleased skipMusicIntro spaceUsed tmp10 tmp6 tmp7 tmp8 tmp9
                treasureUnlocked ultraPrideMet wasCharging wasDark wasInvulnerable whatstart withoutShell`,
            "number <- undefined": `
                arcadeRoom bossRoom challengeNumber challengeRoom currentRoom curseRoom firstBossRoom lastDevilFloor libraryRoom
                miniBossRoom playerSkin previousRoom sacrificeRoom secondTreasureRoom secretRoom shopRoom skinBeforeAnkh superSecretRoom
                treasureRoom`,
            "boolean | number": `
                altBossForm areBossesSwapped bossMusic cavesWaveFloor challengeRoomType depthsWaveFloor devilRoomState firstBossVariant
                heavenlyLight heldThrowable krampusFloor musicIntro revivedBy wideScreen windowSize wombWaveFloor`,
            "Item[]": `
                angelPool bossPool challengePool chestPool devilPool extraTreasurePool itemPool libraryPool passiveItems secretRoomPool
                shopPool treasurePool`,
            Page: `
                cutscene itemOverlay mainMenu menuOptions minimapClip oldRoomClip other p screenFrame secretViewer subtitle unlockWindow`,
            "number[]": `
                challengeUnlocks chapterClearCount cipherDigits costumeSlots itemCounts mapPickupIcons miniBossesLeft pillEffects pillLooks
                playerTint tintedRocks`,
            Unset: "black bosslv1 chap chesttype donelev g m passw sceneCover",
            string: "bossMusicName lastSoundName macVersion quality secondTrinketName textSave trinketName windowsVersion",
            "boolean[]": "announcedUnlocks collectedItems killedBosses ownedCostumes roomsSetUp seenRooms unlocks",
            Scratch: "tmp1 tmp11 tmp2 tmp3 tmp4 tmp5",
            "SoundClip <- undefined": "flyBuzz jingle music nextMusic",
            "number[][]": "roomBlockForms roomBlockFrames roomBlownTiles savedEnemyForms savedEnemyVariants",
            "(boolean | number)[]": "defeatedMiniBosses savedCharges visitedRooms",
            "boolean <- undefined": "isCurseRoomDiscovered isLibraryDiscovered isSacrificeKnown",
            "(number | string)[]": "achievementNames foundSecrets",
            BitmapData: "minimapBitmap oldRoomBitmap",
            "Boss <- number": "bossNumber secondBoss",
            "Character <- number | undefined": "character characterBeforeAnkh",
            ColorTransform: "fadeTransform tint",
            ContextMenu: "contextMenu menu",
            Index: "exitDoor index j",
            "Trinket <- number | undefined": "secondTrinket trinket",
            "number <- boolean": "itemCharge tearDelay",
            "number[][][]": "roomCraters roomPickups",
            "string[] <- (string | number)[]": "itemNames itemSubtitles",
            "ActiveItem <- number": "activeItem",
            "Card <- number | undefined": "heldPillOrCard",
            Hud: "hud",
            "Index[]": "unlockDigits",
            "Index[] <- undefined": "roomLayouts",
            "Item <- number": "activeItemId",
            "Page <- undefined": "pauseMenu",
            Room: "room",
            SaveFile: "saveFile",
            SoundClip: "lightningSound",
            "SoundClip & Page <- SoundClip | Page | Thing | undefined": "current",
            "SoundClip[]": "playingSounds",
            "Trinket[]": "trinketPool",
            "boolean <- number": "cainsEyeActive",
            "boolean[][]": "droppedLoot",
            "number | string": "shownUnlock",
            "number[][] <- (number | number[])[]": "resolutions",
            "string <- undefined": "movieUrl",
            "string[]": "saveFields",
            unknown: "debugText",
            "{[sound: string]: boolean} <- boolean[]": "soundsThisFrame",
        },
    },
    Room: {
        about: "One room of the game with all of its logic, sprite 6765. The next room is another clip of the same kind.",
        extends: "MovieClip",
        members: [
            "[block: `de${number}`]: Thing",
            "[tile: number]: Picture",
        ],
        variables: {
            number: `
                aimX aimY ascentTimer averageFps axenf ayenf bestPathTile birdFootState bitmapScale bloodLust bloodLustFactor
                bloodRainTimer blueFliesToKeep blueFliesToSpawn blueFlyCount blueFlyIndex boilCount bombRainTimer bossBarCount
                bossDeathTimer bossHealthFraction bossesLeft brimstoneCharge challengeStage challengeTimer chargeDirectionX chargeDirectionY
                chargeFlashTimer chargeFrame chaseTargetX chaseTargetY chestX chestY chubEternalSpawnCount chubSegmentCount chubSpawnChance
                chubSpawnTimer coinsToSpawn collisionColumns collisionRows currentSpeed deathSize degreesToRadians demonForm
                distantAdmirationCount dukeFlyCount dukeFlyDistance dyeEndFrame effectsCreated enemiesCreated enemyCount enemySlowTimer
                eternalFlyCount eternalHeartCount eternalHitCount eternalSpawnCount exitY facingDirection familiarPoseTimer fearTimer
                fireShotCounter flyCount foreverAloneCount framesSinceClear freezeTimer gameOverTimer generationAttempts gibLoad
                goodsWithoutItem gridCellCapacity gridCellSize gridColumns gridLeft gridPixelWidth gridTop guardianAngelCount halfTileSize
                haloFlyCount headFrame headPictureX healthFactor heartFlashTimer heartPhase hitRadius idleMoveXFrame idleMoveYFrame
                idleShootXFrame idleShootYFrame invulnerableUntil itemUseDelay knifeDistance knifeSpeed laserDamage laserDamageFactor
                laserLength laserOriginX laserOriginY lastBabyType lastBombFrame lastBossSoundFrame lastChargeFrame lastChargeSoundFrame
                lastCheckedTile lastDamageSource lastEnemyCount lastFrameTime lastHeartPhase lastIsaacTeleportFrame lastItemFrame
                lastItemSoundFrame lastMomAction lastMomCallFrame lastMomLaughFrame lastVoiceFrame lockTile lusts machineBusyUntil mapMaxY
                mapMinX mapMinY massShare maxBossCount mergeCount missileTimer momNextActionFrame momPartCount nextBlockFrame nextBlockIndex
                nextHitCountFrame nextSplitFrame nextVolleyFrame optionsLeft orbitalCount orbitalSpacing otherMassShare otherSlot ownTileX
                ownTileY pillBombsLeft placedBlockCount playerIndex playerSlowTimer ponyDirectionX ponyDirectionY ponyGraceTimer
                ponyStartFrame predictedOffsetX previousArmor previousBabyType previousBossBarCount previousHp pushingUntil
                qualityRaiseTimer razorBonus reach recentBoilSpawns relativeSpeed relativeVelocityX relativeVelocityY restartKeyTimer
                roomBitmapHeight roomBitmapWidth roomEternalPenalty roomFrame savedPlayerFrame shieldTimer shootPoseTimer
                shootingFamiliarCount slideAxisUntil slideStartX slideStartY soulHeartFlashTimer spikeTile stickyTimer targetTileX
                targetTileY tearCharge tearEyeSide teleportFrame thingsCreated thirtyDegrees tileSize tmp15 trapdoorX unicornTimer
                unlockProgress unusedChargeDelay unusedRadius vectorX vectorY wormSegmentCount yyo`,
            boolean: `
                allEternal bodyFamiliarPending bombBagSpawned bossHeartDropped bossRewardGiven bossVariantDecided bumFriendSpawned
                canBeEternal canSearchPath candleBurning challengeHeartsDropped chubListStarted cubeOfMeatSpawned daddyLonglegsSpawned
                daggerSpawned deadCatSpawned didBibleKillMom doorsForcedOpen doorsOpened fightMusicEnded firedLaser hairballSpawned
                hasBeenClear hasCreatedEffect hasDevilDoor hasDevilPower hasEmotionSound hasGurdy hasNoWay hasSpecialLayout hidesHats
                holyWaterSpawned isAutoQuality isBabylonActive isBibleActive isBloodRaining isBrimstone isDeadSeaScrolls
                isDevilRoom isDirectionKeyDown isErrorRoom isEternalBossDecided isEvenFrame isFifthFrame isGamekidActive isGuppy
                isIsaacFight isItemPush isMomsBraActive isMouseDown isMovementBlocked isNextBombReady isPathClear isPoisonGasPending
                isPolaroidNext isRepeatJump isRestoredRoom isRoomBuilt isRoomSetUp isRunning takesFromShopPool isSaleUsed isSatanHpRaised isSecondLokiCreated isSpaceDown
                isSpaceHandled isTenthFrame isThirdFrame isUpscaled isYellowHollow itemFromChest keepsPlayerInside littleChadSpawned
                littleChubbySpawned miniBossRewardGiven monstroExtraStep mustClearTiles noHomingShots oneUpSpawned pacoo pauseKeyReleased
                pausedByOverlay peeperSpawned pilll playerTookDamage playerWasHit playsWalkerVoice puddlesSlowPlayer relicSpawned
                resetPlayerPose sackOfPenniesSpawned secondMeatSpawned shieldBlink showsUsedItem skipNextKillHeal spendsCharge
                suppressEternal tmp18 unhurtInRoom usedExtraSearch usesFloorLook versusTextShown wasRunning wtfpsh`,
            "number[]": `
                altChapterBosses altLayoutRanges cellsBetweenPits deadEnds frontier healthByKind itemCounts layoutRanges massByKind
                blockedNeighbors neighborTiles nextFrontier orbitalIndices otherBlastedCells outlineStepByKind pickupsToDrop playerOnlyThings profileStarts
                radii reflectedShots roomsToCharge sectionTimes solidTiles tileValues unusedNeighborMarks webCells`,
            "number <- undefined": `
                chargeStartFrame decoyTimer distance eternalHeartTimer familiarTearKind ignoredTile ignoredTileValue ladderTile laserTimer
                lastChargeStart lastLadderTile lineStartTile mapMaxX ponyChargeTimer portableSlotTimer previousHeadX
                previousHeadY roomBossVariant savedRandomAngle savedRandomLength skin teleportTarget`,
            Scratch: "aux1 aux2 aux3 tmp0 tmp1 tmp10 tmp11 tmp12 tmp13 tmp14 tmp2 tmp3 tmp4 tmp5 tmp6 tmp7 tmp8 tmp9",
            Thing: `
                bottomDoor deathBoss dukeOfFlies fifth fourth harmfulPuddle lastOrbitalFly leftDoor lifestealBoss minimapTile missileTarget
                momsHeart momsKnife peepBoss previousHead rightDoor satanBoss topDoor`,
            Unset: "ahsut boss chestopenchestopen clevzc drawer gopill gro hops leg mhheart nomore pauseSnapshotClip shadowCanvas tgr2 tier",
            "Thing[]": `
                chubSegments doors effects heartEnemies maskEnemies momParts regrowingTiles scolexSegments shootingFamiliars shootingFires
                things`,
            Picture: "background craterClip creepLayer floorHolder ladderClip roomLayout shadowClip stainClip tileClip",
            "boolean | number": `
                beggarPrizePool blackBloodMode bossVariant hasNoEffect hazardKind isDamagingFamiliar isMiniBossBar pickupToDrop wasVisited`,
            BitmapData: "backgroundBitmap gibsBitmap playerSideGrid rockBitmap shadowStamp stainBitmap testedPairs thingGrid",
            "Thing <- false | undefined": `
                blueFlyTarget decoy higherThing lastFamiliarTarget lastFollower lowerThing player realPlayer`,
            Index: "activeMomPart i index j k n",
            "Thing <- undefined": "holyWaterFamiliar isaacsHeadFamiliar lastBaby soulFamiliar",
            "boolean <- undefined": "chargeReleased givesChallengeItems scatterSpawn spitBigSpider",
            string: "curseName effectName savedQuality thingSymbol",
            ColorTransform: "creepColor enemyShotColor stainColor",
            "number[][]": "championColors edgePointsX edgePointsY",
            "unknown[]": "unusedLateThingList unusedThingList wb",
            "number <- boolean": "bombRainType lastPlayerFire",
            "string[] <- (string | number)[]": "altFloorNames floorNames",
            "BitmapData <- undefined": "pauseSnapshot",
            "Item <- number": "lastLibraryPick",
            "Matrix <- number": "drawMatrix",
            Point: "shadowPoint",
            "Thing & Picture & Thing[] <- Thing | Picture | Thing[] | false | number | undefined": "other",
            "Thing <- Page | number | undefined | false": "current",
            "Thing <- Picture | number | undefined | false": "third",
            "Thing <- false | number | undefined": "openingContainer",
            "[x: number, y: number, blastType?: boolean | number, poisonType?: number][]": "pendingExplosions",
            "boolean <- Thing | number | undefined": "flag",
            "boolean <- number": "ignoresSpikes",
            "boolean | number | string": "pushedTile",
            "boolean[]": "shopGoodsLeft",
            "number <- boolean | undefined": "isFullHeartHit lowestItemCharge",
            "number[][] <- (number | number[])[]": "bossVariantColors",
            unknown: "debugMessage",
            "{onMouseDown?: () => void; onMouseUp?: () => void}": "mouseListener",
        },
    },
    Thing: {
        about: "Everything that a room creates: the player, enemies, shots, pickups, blocks, doors and effects.",
        extends: "MovieClip",
        members: [
            "[link: `n${number} ${number}`]: Picture",
            "[bead: `n${number}`]: Picture",
        ],
        variables: {
            boolean: `
                actionDone actsWhileAppearing alwaysSplatters belongsToBoss bossDropDone breaksRocks burstShotsDone c2 canBeOnSale canFlip
                dealsFullHeart deathEffectDone deathShotsDone didSearchChain didStartSplash didTaunt diesOnContact doesNotExplode dropsBombs
                dropsBossHeart firesStrongTears fliesSideways forceHealthBar gotHeadBonus hadTarget hasAimed hasAllowedNextBomb hasAppeared
                hasClearPath hasCrossedScreen hasEternalDrop hasFlyMovement hasHealthBar hasLaser hasLostEye hasNoBossBar hasPlayedEndSound
                hasSentHorse hasSpawnedSibling hasSummoned hasVariantDrop heartFound heartSplitDone hitsOnlyPlayer ignoresEnemies
                ignoresWalls isApproaching isArcadeDoor isBlownOpen isBombTurn isBoss isBossClone isBroken isBumFriend isChainBroken
                isChallengeDoor isChasing isChubberWorm isCurseDoor isDaddyLonglegs isDeathHandled isDecoy isDetached isDevilDoor
                isEarlyBurst isEmpty isEnding isEternalFly isExplosive isFart isFast isFetusBomb isFinished isFlame isFly isFlyPoop
                isFriendly isGolden isGuardianAngel isGusher isHairball isHeadless isHolyPuddle isHolyWater isHorse isHugeBlast isHunting
                isIdle isInUse isInvulnerable isIpecacShot isKnife isLeaping isLibraryDoor isLightBeam isLittleChubby isLivingBoss
                isMadeByEnemy isNearWall isNumberOneTear isOpen isPeeper isPestilenceHead isPiercing isPlayerClose isProjectile
                isPushingObstacle isSacrificialDagger isScythe isSecondMeat isSecondTreasureDoor isSecretDoor isSmallCopy isSpilled
                isSpinReversed isSplitCopy isSuperSecretDoor isTailAdjusted isTangible isTooth isTreasureDoor isWeakBlast isWrathBomb
                jumpsNext justRetried keepsFrameOnDeath leadsToSecret mager nod orbitsDuke passesThroughEnemies phaseStarted
                prefersHorizontal reflectsTears releasesFlies shootsThree shop skipsCollision splatterPending splitShotsDone
                staysDuringFight stealsKeysOrBombs tmp10 turnsOnBump unusedIgnoresEnemies usesWalkFrames visible wasHurt wasLastSegment
                wasMiniBoss wasSlowedByWeb weapon`,
            number: `
                aloneTimer angle attackRepeats babyType ballz bleedTimer blockIndex bossPhase burrowFrame chargeLoops chaseSpeed
                collisionSkipTimer creepBrightness currentTile damage doorCell drawDepth driftX driftY enemyNumber
                extraAttacks eyeQuota facingDirection facingX facingY fallAcceleration fallSpeed familiarFireDelay firee fleeTimer
                flyTargetCell frame freezeTimer gridimer growTimer guardThreshold heightCheckDelay hideFailCount hitsLeft hopState hp
                hpAtCharge hpCheckpoint hppp jumpSpeed laserLength laserSoundFrame lastActionFrame lastAttack lastChargeFrame 
                lastFireHissFrame lastGroanFrame lastHazardHitFrame lastLaserFrame lastStaggerFrame lastWanderFrame launchFrame leapVelocity
                limitCounter lingerTimer mass maxHp md modeStartFrame momPart nextBumpSoundFrame nuts pathTimer pickupGiverType
                pocketPicture poisonDamage poisonTimer positionX positionY pushX pushY regenerationCount rejectedSpotCount
                restsUntil retreatTimer rotn satanPhase savedX savedY sca segmentIndex segmentNumber shellPrize shotCharge slothExtraAttacks
                slowKind slowTimer speedFactor splatColor splitLevel stompFrame stompNumber streamAimX streamAimY subtype targetRoom
                teleportCharge tileAhead tileIndex tiletimer tiltOffsetX tintEndFrame touchImmuneUntil trinketEffect velocityX velocityY
                waitTimer wallAngle wallHitCount waveIndex waveStepX waveStepY wormSegment`,
            Thing: `
                body bottomWall current floorPicture headPicture leftWall linked2 partnerTear pedestal pickupIcon rightWall shadow topWall
                variantSprite`,
            "number <- boolean": `
                altState dealsContactDamage direction fire hasBumped hasFollower isBlueFly lastAction launchState meatLevel miniBossLevel
                poisonDuration poisonType voiceStage wtf`,
            "number <- undefined": `
                aimX aimY championType cocoonTimer currentAction heightOffset page shotWindupTimer spinTimer summonTimer variant`,
            "boolean | number": "birdType extraLifeType fallsSlowly homing isEternal isFlying trinketFamiliar",
            "number <- boolean | undefined": "babyKind carriedBomb championColor chargeState isChampion",
            Scratch: "tmp1 tmp2 tmp3",
            Unset: "freez sac speczo",
            "boolean <- undefined": "hasChampionColor isTimeAffected wasWandering",
            "number[]": "trailPoses trailX trailY",
            "Kind <- number": "kind shooterKind",
            Picture: "p sprite",
            "boolean[]": "alreadyHit checkedCells",
            ColorTransform: "tint",
            Index: "directionBefore index lastDirection",
            "Item <- number": "item",
            MovieClip: "flipClip",
            "Thing <- false | undefined | number": "linked",
            "Thing[] <- (Thing | number)[]": "chubSegments",
            "number[] <- number": "pathGrid",
            string: "name",
        },
    },
    Picture: {
        about: "The picture of a thing and the parts it consists of, `sprite` of a thing in most cases.",
        extends: "MovieClip",
        members: [
            "[part: `n${number}` | `s${number}` | `hat${number}`]: Picture",
        ],
        variables: {
            Picture: `
                bb beam beggarPart0 beggarPart1 beggarPart2 beggarPart3 beggarPart4 body bottomWall doorKey floorPicture hat0 hat5 head
                headPicture holyAura item j kind leftWall p pedestal ponyHead rightWall shadow shieldBubble shop sprite swarmerBody t
                topWall variantPicture variantSprite veins`,
            boolean: "actsNow diesOnContact firesNow isFinished isOpen orbitsDuke",
            number: "ballz frame",
            ColorTransform: "tint",
            Index: "index",
            Scratch: "tmp1",
            "number <- boolean": "fire",
        },
    },
    Hud: {
        about: "The display at the top of the screen: hearts, map, money, trinkets and the bar of the boss.",
        extends: "MovieClip",
        variables: {
            Page: `
                bossBar counterIcons floorNameBox hardModeIcon heartBar item keyIcon labelBackground pauseMenu pillIcon pillLabel
                secondLabelBackground secondTrinketIcon secondTrinketLabel sprite st1 trinketIcon trinketLabel`,
            string: "floorName livesText secondTrinketName trinketName",
            "number <- string": "bombsText coinsText keysText",
            "Page <- false": "weapon",
        },
    },
    Page: {
        about: "The menus with their pages, buttons and switches, and the parts of the display.",
        extends: "MovieClip",
        members: [
            "[part: `n${number}` | `i${number}` | `c${number}` | `h${number}` | `r${number}` | `bq${number}`]: Page",
        ],
        variables: {
            Page: `
                azertySwitch body bossBar characterInfo characterPage current damageBar deathPlace ending11 ending12 ending13 endingsList
                exitPrompt floorPicture fullscreenSwitch h0 hardModeSwitch hat0 hat5 head headPicture holyAura i19 i4 i5 i6 killerPicture
                kind labelBackground largeSizeButton leftySwitch mediumSizeButton menuPages musicSwitch muteSwitch n1 n2 n3 n4 name p
                pedestal ponyHead r0 rangeBar shadow shieldBubble smallSizeButton speedBar sprite st1 statsPage subtype variantSprite`,
            number: `
                aimX aimY angle characterCount frame hp openChallenges positionX positionY secretIndex tmp5 tmp6 tmp7 tmp8 vectorX vectorY
                waitTimer`,
            boolean: "closeRequested escapePressed isFinished isUnlockShown randomKeyReleased showsSecrets",
            Scratch: "tmp1 tmp2 tmp3 tmp4",
            Index: "i index n",
            Character: "chosenCharacter turnSpeed",
            ColorTransform: "tint",
            MovieClip: "chosenMark",
            "Page <- false | number | undefined": "linked",
            "Page <- number": "shellPrize",
            SaveFile: "saveFile",
            "boolean | number": "chargeState",
            "number <- boolean": "fire",
            "number <- undefined": "page",
            "number | string": "hoveredItemName",
            "number[]": "unlockedCharacters",
            string: "appPath",
            "string <- number | undefined": "caption",
        },
    },
    SoundClip: {
        about: "A clip that plays one sound.",
        extends: "MovieClip",
        variables: {
            boolean: "isFadingOut isFinished isWinJingle loopsForever loopsMusic",
            Sound: "sound",
            number: "waitTimer",
            string: "soundName",
        },
    },
    SaveFile: {
        about: "The file with the progress and the options.",
        members: [
            "data: SaveData",
            "flush(): boolean",
            "clear(): void",
        ],
        variables: {
        },
    },
    SaveData: {
        about: "The progress and the options as they are saved. These names are fixed, old saves have to stay readable.",
        variables: {
            number: "bomb dde deads gams icer pill res rocks rox shits wins",
            boolean: "cocks frog full hard left moff soff",
            "boolean[]": "boss cols lock ulock",
            "(boolean | number)[]": "mwin",
            "boolean | number": "wind",
            "number[]": "lcomp",
            string: "qqal",
            "string[]": "lockor",
        },
    },
};
