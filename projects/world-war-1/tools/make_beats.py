#!/usr/bin/env python3
"""Builds beats/*.json from voiceover.srt (one beat per caption) plus the direction tables below.

    python3 projects/world-war-1/tools/make_beats.py

No chapter cards: every section is {"card": false}; the section title is the era on the timeline bar.
FIX holds caption text where the auto-captions misheard a name or number (timing still comes from the voice).
"""
import json, os, re

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ERAS = [
    ('Hook', 1, 7), ('Sarajevo', 8, 56), ('Dominoes', 57, 100), ('Trenches', 101, 131), ('Gallipoli', 132, 155),
    ('Verdun & Somme', 156, 179), ('Revolution', 180, 210), ('America', 211, 232), ('Last Push', 233, 267),
    ('Armistice', 268, 283), ('Versailles', 284, 369),
]

Q = {'quiet': True}
# first caption, last caption, shot id, type, options
SHOTS = [
    (1, 1, 'h_things', 'INSERT', {}), (2, 2, 'h_things2', 'INSERT', {}), (3, 3, 'h_soldier', 'STORY', {'amb': 'wind'}),
    (4, 4, 'h_turn', 'STORY', {}), (5, 5, 'h_title', 'HOST', {}), (6, 6, 'h_q1', 'HOST', {}), (7, 7, 'h_q2', 'HOST', {}),
    (8, 8, 's_1914', 'HOST', {}), (9, 11, 's_europe', 'INSERT', {}), (12, 13, 's_impossible', 'HOST', {}),
    (14, 15, 's_family', 'HOST', {}), (16, 17, 's_cousins', 'INSERT', {}), (18, 22, 's_cousins2', 'INSERT', {}),
    (23, 24, 's_remember', 'HOST', {}), (25, 28, 's_teams', 'INSERT', {}), (29, 30, 's_dominoes', 'HOST', {}),
    (31, 36, 's_balkans', 'INSERT', {}), (37, 40, 's_arrival', 'STORY', {'amb': 'birds'}), (41, 42, 's_plotters', 'STORY', {}),
    (43, 46, 's_bomb', 'STORY', {}), (47, 47, 's_princip', 'STORY', {}), (48, 49, 's_hospital', 'STORY', {}),
    (50, 54, 's_turn', 'STORY', {}), (55, 56, 's_shots', 'STORY', Q),
    # ---- later eras (drawn after the pilot is approved)
    (57, 64, 'd_blame', 'STORY', {}), (65, 70, 'd_dominoes', 'HOST', {}), (71, 74, 'd_plan', 'INSERT', {}),
    (75, 80, 'd_belgium', 'INSERT', {}), (81, 84, 'd_empire', 'INSERT', {}), (85, 87, 'd_cheer', 'STORY', {}),
    (88, 92, 'd_marne', 'INSERT', {}), (93, 95, 'd_dig', 'STORY', {}), (96, 100, 'd_line', 'INSERT', {}),
    (101, 105, 't_life', 'STORY', {'amb': 'wind'}), (106, 110, 't_watch', 'STORY', {}), (111, 112, 't_coat', 'STORY', {}),
    (113, 117, 't_truce', 'STORY', {}), (118, 120, 't_problem', 'HOST', {}), (121, 124, 't_gas', 'STORY', Q),
    (125, 128, 't_kleenex', 'INSERT', {}), (129, 131, 'g_churchill', 'INSERT', {}), (132, 137, 'g_landing', 'STORY', {'amb': 'waves'}),
    (138, 140, 'g_kemal', 'STORY', {}), (141, 146, 'g_after', 'STORY', {}), (147, 149, 'g_lusitania', 'STORY', Q),
    (150, 155, 'g_armenia', 'STORY', Q), (156, 157, 'v_idea', 'HOST', Q), (158, 165, 'v_verdun', 'STORY', Q),
    (166, 170, 'v_somme', 'STORY', Q), (171, 179, 'v_day1', 'STORY', Q), (180, 186, 'r_tank', 'STORY', {}),
    (187, 195, 'r_russia', 'STORY', {}), (196, 202, 'r_lenin', 'INSERT', {}), (203, 206, 'r_asylum', 'INSERT', {}),
    (207, 210, 'r_windsor', 'INSERT', {}), (211, 214, 'a_problem', 'HOST', {}), (215, 223, 'a_telegram', 'INSERT', {}),
    (224, 226, 'a_war', 'INSERT', {}), (227, 232, 'a_mud', 'STORY', Q), (233, 240, 'l_spring', 'INSERT', {}),
    (241, 245, 'l_supplies', 'STORY', {}), (246, 252, 'l_amiens', 'INSERT', {}), (253, 261, 'l_flu', 'STORY', Q),
    (262, 267, 'l_kaiser', 'STORY', {}), (268, 283, 'x_armistice', 'STORY', Q), (284, 290, 'v_toll', 'STORY', Q),
    (291, 297, 'v_empires', 'INSERT', {}), (298, 305, 'v_mideast', 'INSERT', {}), (306, 315, 'v_home', 'STORY', {}),
    (316, 327, 'v_treaty', 'STORY', {}), (328, 333, 'v_answer1', 'HOST', {}), (334, 345, 'v_answer2', 'STORY', {}),
    (346, 353, 'v_cousins', 'INSERT', {}), (354, 358, 'v_bill', 'INSERT', {}), (359, 369, 'v_end', 'STORY', Q),
]

FIX = {
    1: 'The watch on your wrist, the tissue in your pocket, the clock that jumps forward an',
    16: 'King George V of Britain, Kaiser Wilhelm II of Germany,',
    22: 'Willy and Nicky.',
    34: 'Austria-Hungary has just grabbed a province there called Bosnia.',
    37: 'Sarajevo, the capital of Bosnia. Archduke Franz Ferdinand, the heir to the throne of Austria-Hungary,',
    41: 'Hidden in those crowds are six young men with bombs and pistols, Bosnian Serbs, helped',
    45: 'People are hurt, but the Archduke is fine.',
    46: 'The plotters panic and scatter.',
    48: 'After a tense reception at the town hall, Franz Ferdinand decides to visit the wounded',
    56: 'Franz Ferdinand and Sophie both die within the hour. One wrong turn, two shots.',
    57: 'And now, the dominoes. Austria-Hungary blames Serbia.',
    59: 'If Russia steps in to protect Serbia, will you back us?',
    60: "And Germany says yes. Whatever you decide, we're with you.",
    61: 'Historians call it the blank cheque. So Austria-Hungary sends Serbia a list of demands, written',
    66: 'Domino one. Russia begins to mobilise its huge army to protect Serbia.',
    67: 'Domino two. Now the cousins start texting, 1914 style. Willy sends Nicky a telegram.',
    68: 'Please stop your army. Nicky sends one back. Please stop your ally.',
    69: 'Both of them sign off with love. Neither of them stops. Germany declares war on Russia.',
    70: "Domino three. Two days later, it declares war on Russia's friend, France.",
    71: "Domino four. But Germany has a problem. It's stuck between two enemies, France in the west",
    73: 'So years earlier its generals wrote a plan. Knock out France fast, in about six weeks, before',
    80: 'the treaty a scrap of paper. Domino five.',
    87: "Everyone says the same thing. It'll be over by Christmas. At first, the German plan works.",
    92: 'Paris even sends soldiers to the front in about 600 taxis, meters running. The Germans',
    102: 'Mud. Rats the size of cats. Lice in every seam of your clothes. Feet that rotted in',
    121: 'In April 1915, near the Belgian town of Ypres, the Germans opened thousands of metal cylinders',
    127: 'After the war, the company that made it turned the leftover idea into something new,',
    130: 'Churchill, in charge of the navy, said why keep smashing into the wall in France?',
    140: 'They hold. The fighting drags on for eight months in heat, flies and disease.',
    147: 'That same year, a German submarine sinks the British ocean liner Lusitania off the coast of Ireland.',
    161: 'They shall not pass. The battle lasts ten months.',
    167: 'The Somme. For a week, British guns fire more than a million and a half shells at the German',
    171: 'On the 1st of July, 1916, at 7:30 in the morning, whistles blow and the men climb out.',
    178: 'The Battle of the Somme goes on until November.',
    180: 'At the Somme, though, the British also tried something new.',
    182: 'shrug off bullets. To keep it secret, workers were told they were building water carriers.',
    184: 'Tanks. The first tanks were slow, hot, deafening and broke down constantly.',
    194: 'And Nicholas, cousin Nicky, gives up his throne.',
    201: 'Within months, Lenin and his Bolsheviks seize power.',
    208: 'His family name is German. Saxe-Coburg and Gotha.',
    209: 'So he changes it to something very English. Windsor.',
    214: 'America. In early 1917, Germany decides to sink any ship near Britain,',
    217: 'Their foreign minister, Arthur Zimmermann, sends a secret telegram to Mexico.',
    218: "If America joins the war, he says, join us, and we'll help you win back Texas,",
    219: 'New Mexico and Arizona. British codebreakers intercept the telegram,',
    223: "Then Zimmermann admits it's real.",
    228: 'at a Belgian village called Passchendaele.',
    230: 'Men and horses slip off wooden duckboards and drown in the mud.',
    231: 'They take the village, a ruin,',
    232: 'in November. Hundreds of thousands are dead or wounded on both sides.',
    234: 'Fresh troops from the east, new tactics, small, fast assault squads',
    246: 'On the 8th of August, the Allies strike back near Amiens',
    264: "The Kaiser's own generals tell him the army won't follow him anymore.",
    266: 'and flees to the Netherlands.',
    267: 'Two cousins down. Two days later,',
    281: "He is killed at 10:59. At 11 o'clock, the guns stop.",
    297: 'Lithuania.',
    323: 'Its army is cut to a hundred thousand men',
    328: "And here's where our two questions meet.",
    335: 'When the French general Ferdinand Foch saw the treaty,',
    342: "was a corporal who swore he'd never accept that defeat.",
    347: 'Nicky lost his throne and in 1918,',
}

# caption number -> words to emphasise
EM = {1: ['watch'], 2: ['trench'], 3: ['one'], 4: ['20'], 5: ['World'], 8: ['1914.'], 15: ['family.'], 24: ['one'],
      29: ['dominoes.'], 36: ['28th'], 39: ['anniversary.'], 43: ['bomb.'], 50: ['nobody'], 51: ['right'], 53: ['reverse.'], 54: ['stalls,']}

# caption number -> sound effects [kind, when, volume]
SFX = {
    1: [['tick', 'w:watch', 0.5], ['pop', 'w:tissue', 0.5], ['tick', 'w:clock', 0.5]],
    2: [['boing', 4, 0.5], ['whoosh', 'w:coat', 0.4]],
    3: [['rumble', 0, 0.5], ['thud', 'w:war,', 0.5]],
    4: [['boing', 'w:wrong', 0.5], ['ticks', 'w:20', 0.5]],
    8: [['whoosh', 0, 0.5], ['ding', 'w:1914.', 0.4]],
    11: [['blip', 'w:telephones', 0.4]],
    13: [['pop', 'w:expensive,', 0.4], ['pop', 'w:connected,', 0.4], ['pop', 'w:civilized.', 0.4]],
    15: [['ding', 'w:family.', 0.4]],
    22: [['paper', 0, 0.5]],
    26: [['pop', 'w:Germany', 0.4], ['pop', 'w:Austria-Hungary,', 0.4]],
    27: [['pop', 'w:France', 0.4], ['pop', 'w:Russia,', 0.4]],
    30: [['thud', 'w:Knock', 0.5], ['ticks', 'w:row', 0.5]],
    40: [['gallop', 0, 0.2]],
    43: [['whoosh', 'w:throws', 0.5]],
    44: [['boing', 'w:bounces', 0.5], ['thud', 'w:explodes', 0.6]],
    46: [['slide_down', 0, 0.4]],
    50: [['scribble', 'w:changed,', 0.4]],
    51: [['boing', 'w:right', 0.5]],
    52: [['slam', 'w:wrong', 0.4]],
    53: [['slide_down', 'w:reverse.', 0.4]],
    54: [['thud', 'w:stalls,', 0.5]],
    60: [['pop', 'w:yes.', 0.4]],
    77: [['drum', 0, 0.4]],
    97: [['pops', 'w:machine', 0.5], ['pops', 'w:barbed', 0.5]],
    98: [['pops', 6, 0.5], ['pops', 40, 0.5], ['pops', 80, 0.5]],
    104: [['pops', 20, 0.35], ['pops', 90, 0.35]],
    115: [['pop', 'w:shook', 0.4]],
    136: [['pops', 6, 0.5], ['pops', 50, 0.5], ['pops', 100, 0.5]],
    137: [['pops', 4, 0.5]],
    234: [['pops', 20, 0.4], ['gallop', 0, 0.3]],
    247: [['pops', 10, 0.45], ['rumble', 0, 0.4], ['pops', 60, 0.45]],
}


def read_srt(path):
    out = []
    for block in re.split(r'\n\s*\n', open(path, encoding='utf-8').read().strip()):
        lines = block.strip().splitlines()
        out.append((int(lines[0]), ' '.join(lines[2:]).strip()))
    return out


def emphasise(text, words):
    for w in words:
        if w not in text.split():
            raise SystemExit(f'emphasis word {w!r} not in caption: {text}')
        text = re.sub(r'(?<!\S)' + re.escape(w) + r'(?!\S)', f'*{w}*', text, count=1)
    return text


def main():
    caps = read_srt(os.path.join(HERE, 'voiceover.srt'))
    shot_of = {}
    for a, b, shot, kind, opts in SHOTS:
        for n in range(a, b + 1):
            shot_of[n] = (shot, kind, opts)
    os.makedirs(os.path.join(HERE, 'beats'), exist_ok=True)
    for old in os.listdir(os.path.join(HERE, 'beats')):
        os.remove(os.path.join(HERE, 'beats', old))
    for i, (title, a, b) in enumerate(ERAS):
        beats = []
        for n, text in caps:
            if not a <= n <= b:
                continue
            shot, kind, opts = shot_of[n]
            beat = {'id': f'c{n:03d}', 'shot': f'k{n:03d}', 'type': kind, 'text': emphasise(FIX.get(n, text), EM.get(n, [])), 'date': None}
            beat.update(opts)
            if n in SFX and not opts.get('quiet'):
                beat['sfx'] = SFX[n]
            beats.append(beat)
        slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
        json.dump({'title': title, 'sections': [{'title': title, 'card': False, 'beats': beats}]},
                  open(os.path.join(HERE, 'beats', f'{i:02d}-{slug}.json'), 'w'), indent=1, ensure_ascii=False)
    print(f'{len(caps)} beats in {len(ERAS)} eras')


if __name__ == '__main__':
    main()
