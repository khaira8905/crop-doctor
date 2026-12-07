"""Pick a backbone: linear probe on PlantDoc (real field photos), train -> test."""
import time
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from features import extract
from labels import plantdoc

tr_p, tr_y = plantdoc("train")
te_p, te_y = plantdoc("test")
print("plantdoc train", len(tr_p), "test", len(te_p))
for bb in ["mobilenet", "lite4"]:
    t = time.time()
    Xtr, s_tr = extract(tr_p, bb)
    Xte, s_te = extract(te_p, bb)
    dt = (time.time() - t) / (len(tr_p) + len(te_p))
    ytr, yte = np.array(tr_y)[s_tr], np.array(te_y)[s_te]
    sc = StandardScaler().fit(Xtr)
    clf = LogisticRegression(max_iter=3000, C=0.05).fit(sc.transform(Xtr), ytr)
    acc = (clf.predict(sc.transform(Xte)) == yte).mean()
    np.savez_compressed(f"pd_{bb}.npz", Xtr=Xtr, ytr=ytr, Xte=Xte, yte=yte)
    print(f"{bb}: dim={Xtr.shape[1]} field-test acc={acc:.3f}  {dt*1000:.0f} ms/img")
