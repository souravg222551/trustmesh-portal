# AI image detector

`train.ipynb` fine-tunes [DINOv2](https://huggingface.co/facebook/dinov2-base) to estimate if an image is real or AI-made. It uses a small part of the [OpenFake](https://huggingface.co/datasets/ComplexDataLab/OpenFake) dataset and runs on a free GPU in Google Colab or Kaggle.

The model is tested on AI tools that it never saw in training, and on images people posted on Reddit.

OpenFake has a CC BY-NC 4.0 licence, so a model trained on it is for non-commercial use only.

## On the website

`export.ipynb` makes a small copy of the model and checks that it gives the same answers. The website runs that copy itself, with ONNX Runtime, in `lib/detector.ts`.

The file is too large for Git. `scripts/download-model.mjs` downloads the version named in `model.json` from Hugging Face before each build. Without it, the site uses only Sightengine.

The model gives one of three answers: AI, no sign of AI, or not sure. The limits were chosen on the validation images only.
