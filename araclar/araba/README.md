# Araba modeli

Gönderilen Blender dosyasını oyunun okuduğu `model/devriye.bin` ve `model/devriye-az.bin` dosyalarına çevirir.

```bash
export ARABA_IS=./araba-is/            # ara dosyalar
python -I dokum.py -- araba.blend $ARABA_IS/parca.npz   # Blender modülü (bpy) olan Python ile
python alan.py                         # gövde, tavan ve cam uzaklıkları
python govde.py                        # camları açar, kabini ve bagajı oyar, kapağı ve kapıyı ayırır
python ic.py                           # göğüs, direksiyon, koltuklar
python birlestir.py ../../model/devriye.bin
python birlestir.py ../../model/devriye-az.bin .3
```

Gerekenler: numpy, scipy, scikit-image, fast-simplification ve `dokum.py` için bpy. Parça numaraları (`cam.py`, `govde.py`) bu modele göredir; başka bir model için yeniden seçilir.
