"""Sync phrases per clip (what the brief syncs each clip to), shared by make_beats.py and build_manifest.py."""
KEYS = {  # key phrases inside each clip (what the brief syncs to); time = when that phrase is spoken
 'M1': {'pin': 'This is Sarov', 'sarov': 'Sarov.'},
 'S1': {'sync': 'By Friday morning'}, 'M2': {'sync': 'Scheduled work'}, 'S2': {'sync': 'serious consequences'},
 'S3': {'sync': 'The site was industrial'}, 'S4': {'sync': 'Five employees'}, 'S5': {'sync': 'Radiation, they say'},
 'S6': {'sync': 'Russian media report'}, 'M3': {'sync': 'Ukrainian drones hit', 'list': 'Sarov was not on the list'},
 'S7': {'sync': 'have not linked'}, 'M4': {'sync': 'disappears.', 'arzamas': 'nearest town, Arzamas.', 'a16': 'Arzamas-Sixteen.'},
 'M5': {'sync': 'carried thousands'}, 'M6': {'sync': 'an American weather plane', 'dust': 'Radioactive dust.'},
 'M7': {'sync': 'Over an Arctic island'}, 'M8': {'sync': 'scientists from Los Alamos'},
 'S9': {'sync': 'Scientists at Los Alamos'},
 'M9': {'sync': 'Chelyabinsk-Sixty-Five,'}, 'M10': {'chernobyl': 'after Chernobyl,', 'sync': 'It came from a power plant in Sweden'},
 'M11': {'sync': 'a radioactive cloud drifted'}, 
 'M12': {'severo': 'Then the nearby city', 'spike': 'a short spike in radiation', 'platform': 'on a platform at sea'},
 'S11': {'sync': 'two of the closest'}, 'S12': {'sync': 'the international warning rules'}, 'S13': {'sync': 'told to evacuate'},
 'S14': {'sync': 'five coffins lay'}, 
 'S16a': {'sync': 'put it under sanctions'}, 'S16b': {'sync': 'a briefing on, once again, Burevestnik'},
 'M14': {'sync': 'Open the map on your phone'},
}
