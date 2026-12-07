"""Sort the 1000 ImageNet classes of the base model into a few groups the app can name:
"this looks like a vehicle / an animal / a person ...", or plant-like (plant, fruit or vegetable,
insect). Writes imagenet_groups.json, which train_head.py builds into the model.

Uses WordNet (each ImageNet class is a WordNet noun): a class goes to the first group whose
hypernyms it has. Needs nltk and, in data/: imagenet_class_index.json
(storage.googleapis.com/download.tensorflow.org/data/imagenet_class_index.json) and
nltk/corpora/wordnet.zip (raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip).
"""
import collections
import json

import nltk

nltk.data.path.insert(0, "data/nltk")
from nltk.corpus import wordnet as wn  # noqa: E402

idx = json.load(open("data/imagenet_class_index.json"))
# First matching rule wins (order matters). Each: group, hypernym synset names.
RULES = [
    ('insect', ['invertebrate.n.01']),                    # pests: plant-related
    ('scene', ['geological_formation.n.01', 'body_of_water.n.01', 'land.n.04', 'sandbar.n.01']),
    ('plant', ['plant.n.02', 'fungus.n.01', 'plant_part.n.01', 'natural_object.n.01']),
    ('produce', ['edible_fruit.n.01', 'vegetable.n.01', 'produce.n.01', 'fruit.n.01']),
    ('animal', ['animal.n.01']),
    ('person', ['person.n.01', 'clothing.n.01', 'garment.n.01', 'headdress.n.01', 'footwear.n.02', 'jewelry.n.01']),
    ('vehicle', ['vehicle.n.01', 'craft.n.02', 'conveyance.n.03', 'wheel.n.01']),
    ('food', ['food.n.01', 'food.n.02', 'foodstuff.n.02', 'dish.n.02', 'beverage.n.01']),
    ('machine', ['electronic_equipment.n.01', 'computer.n.01', 'telephone.n.01', 'display.n.06', 'screen.n.01', 'electronic_device.n.01', 'peripheral.n.01', 'machine.n.01']),
    ('building', ['structure.n.01', 'room.n.01', 'area.n.05', 'building.n.01', 'housing.n.01']),
    ('furniture', ['furniture.n.01', 'furnishing.n.02']),
    ('object', ['artifact.n.01', 'object.n.01', 'entity.n.01']),
]
# Things found on farms that are about plants, whatever WordNet says.
OVERRIDE = {'hay': 'plant', 'pot': 'plant', 'greenhouse': 'plant', 'rapeseed': 'plant', 'harvester': 'vehicle', 'thresher': 'vehicle', 'tractor': 'vehicle', 'plow': 'vehicle', 'lawn_mower': 'machine'}
groups = []
for i in range(1000):
    wnid, name = idx[str(i)]
    s = wn.synset_from_pos_and_offset('n', int(wnid[1:]))
    hyp = {h.name() for path in s.hypernym_paths() for h in path}
    g = next(g for g, keys in RULES if any(k in hyp for k in keys))
    g = OVERRIDE.get(name, g)
    groups.append(g)
c = collections.Counter(groups); print(c)
for g in c:
    print(g, [idx[str(i)][1] for i in range(1000) if groups[i] == g][:40])
json.dump({'groups': [g for g, _ in RULES], 'class_group': groups, 'names': [idx[str(i)][1] for i in range(1000)]}, open('imagenet_groups.json', 'w'))
