# What a join waits on beyond reaching its place and room (both read from the event sheets, fe15_joins.py), in the notes' words.
# `checks`: the variables on the join's way in its sheet that settle it (fe15_joins' `checks`; the builder stops if one isn't there),
# cited after the words or where they put `{checks}`; None where the words are Serenes Forest's recruitment page's, for what the
# sheets' checks don't show plainly (they're credited so).
CONDITIONS = {
    'Kliff': ('Once you can leave the village', None),
    'Faye': ('Once you can leave the village', None),
    'Forsyth': ('After Clive joins', None),
    'Python': ("After Clive joins, in the scene on first reaching the Hideout's Mila Idol", ['G_解放軍のアジト1_強制会話_アジト奥']),
    'Luthier': ('Only if Delthea survived the battle at the Sluice Gate', ['G_水門3_デューテ死亡']),
    'Mathilda': ('Only if she survived the battle', ['G_ドゼーの砦3_マチルダ死亡']),
    'Delthea': ('Only if she survived the battle', ['G_水門3_デューテ死亡']),
    'Tatiana': ("Only if Zeke didn't die at Rigel Plains", ['G_リゲル平野4_ジーク死亡']),
    'Zeke': ('Only if Tatiana was rescued before the battle at Rigel Plains, where he then turns green, and he survived it',
             ['G_リゲル平野4_ジークイベント', 'G_リゲル平野4_ジーク死亡']),
    'Genny': ('Once you can leave the Priory', None),
    'Saber': ("After the Wharf's event: talking to the Old Timer there", ['G_ノーヴァの港2_桟橋イベント']),
    'Valbar': ('Only if he survived the battle', ['G_海賊の砦2_バルボ死亡']),
    'Kamui': ('Only if he survived the battle; if Valbar is alive, Valbar must join first', None),
    'Leon': ('Only if he survived the battle; if Valbar is alive, Valbar must join first', None),
    # Zofia Harbor's 出入り口_３姉妹生存チェック, once Zofia Coast is cleared, sets 3姉妹生存チェック if G_ソフィアの海岸3_パオラ死亡 or
    # G_ソフィアの海岸3_カチュア死亡 is 1, and adds both portraits only while it's 0.
    'Palla': ("Only if neither Palla nor Catria died in the battle at Zofia Coast: the harbor's entrance sets {checks} once either has "
              "(G_ソフィアの海岸3_パオラ死亡, G_ソフィアの海岸3_カチュア死亡), and shows the two only while it isn't set.", ['3姉妹生存チェック']),
    'Catria': ("Only if neither Palla nor Catria died in the battle at Zofia Coast: the harbor's entrance sets {checks} once either has "
               "(G_ソフィアの海岸3_パオラ死亡, G_ソフィアの海岸3_カチュア死亡), and shows the two only while it isn't set.", ['3姉妹生存チェック']),
    # Mountain Village's アトラス表示 adds his portrait while ギースの砦クリア済み isn't 1, and after only if his first talk
    # (アトラス仲間入り_選択) has set G_山の村3_アトラス会話.
    'Atlas': ("Only before Grieth's Citadel is cleared, unless you talked to him before then: after, his portrait shows only once his "
              'first talk has taken place ({checks}).', ['ギースの砦クリア済み', 'G_山の村3_アトラス会話']),
    # Each desert's boss falling sets G_ギースの砦内部3_ソニアかディーン (Scripts/砂漠の北.cmb 2, 砂漠の南 1), and the War Room's setup
    # (作戦室_フェード前) then adds that one's portrait: Sonya's after the north desert, Deen's after the south.
    'Sonya': ("Only if Celica's army takes the north desert: its boss falling there puts her in the War Room ({checks}, set by "
              'Scripts/砂漠の北.cmb). Only one of Deen and Sonya joins.', ['G_ギースの砦内部3_ソニアかディーン']),
    'Deen': ("Only if Celica's army takes the south desert: its boss falling there puts him in the War Room ({checks}, set by "
             'Scripts/砂漠の南.cmb). Only one of Deen and Sonya joins.', ['G_ギースの砦内部3_ソニアかディーン']),
    'Nomah': ('Reached once the water is lowered, past the Experience-granting spring', None),
}

# Serenes Forest (fire-emblem-echoes-shadows-valentia/characters/recruitment): the act each unit joins in and how. The act, place, room
# and way are read from the game's event sheets (fe15_joins.py); this is kept as the list of who joins, and as the tests' check.
RECRUITMENT = {
    'Alm': (1, 'Automatically from the start'),
    'Lukas': (1, 'Automatically before leaving Ram Village'),
    'Gray': (1, 'Automatically before leaving Ram Village'),
    'Tobin': (1, 'Automatically before leaving Ram Village'),
    'Kliff': (1, 'Talk to him at the Ram Village Entrance once you can leave'),
    'Faye': (1, 'Talk to her at the Ram Village Entrance once you can leave'),
    'Silque': (1, "Talk to her at the Mila Shrine in the Thieves' Shrine"),
    'Clair': (1, 'Automatically at the dungeon cell in the Southern Outpost'),
    'Clive': (1, 'Automatically at the end of the Deliverance Hideout'),
    'Forsyth': (1, 'Talk to him at the Mila Shrine in the Deliverance Hideout after Clive joins'),
    'Python': (1, 'Talk to him at the Deliverance Hideout Entrance after Clive joins'),
    'Luthier': (3, 'Talk to him at the Forest Village Square'),
    'Mathilda': (3, "Talk to her at the dungeon cell in Desaix's Fortress (if she survived the battle)"),
    'Delthea': (3, 'Talk to her at the Sluice Gate (if Tatarrah was defeated and she survived the battle)'),
    'Tatiana': (4, "Talk to her at the dungeon cell in Nuibaba's Abode (before defeating a single enemy in Rigel Plains)"),
    'Zeke': (4, 'Talk to him at the Rigelian Village House 1 (if you spoke to Tatiana prior to Rigel Plains)'),
    'Mycen': (4, 'Automatically at the end of the chapter'),
    'Celica': (2, 'Automatically from the start'),
    'Mae': (2, 'Automatically before leaving the Priory'),
    'Boey': (2, 'Automatically before leaving the Priory'),
    'Genny': (2, 'Talk to her at the Priory Entrance once you can leave'),
    'Saber': (2, 'Talk to him at the Novis Greatport Tavern after talking to the Old Timer at the Wharf'),
    'Valbar': (2, 'Talk to him at the Pirate Throne (if he survived the battle)'),
    'Kamui': (2, 'Talk to him at the Pirate Throne (if he survived the battle); if Valbar is alive, Valbar must join first'),
    'Leon': (2, 'Talk to him at the Pirate Throne (if he survived the battle); if Valbar is alive, Valbar must join first'),
    'Palla': (3, 'Talk to her at the Zofia Harbor Entrance (if she survived the battle)'),
    'Catria': (3, 'Talk to her at the Zofia Harbor Entrance (if she survived the battle)'),
    'Atlas': (3, 'Talk to him at the Mountain Village House'),
    'Jesse': (3, 'Talk to him at the dungeon cell in the Desert Stronghold'),
    'Sonya': (3, "Talk to her at the War Room in Grieth's Citadel (if Deen was defeated)"),
    'Deen': (3, "Talk to him at the War Room in Grieth's Citadel (if Sonya was defeated)"),
    'Est': (3, "Talk to her at the dungeon cell in Grieth's Citadel"),
    'Nomah': (4, 'Talk to him at the far end of the Temple of Mila after lowering the water (past the Experience-granting spring)'),
    'Conrad': (4, 'Automatically after clearing Dolth Keep'),
}
