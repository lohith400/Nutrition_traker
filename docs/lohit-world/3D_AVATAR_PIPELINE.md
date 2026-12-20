# Custom 3D Avatar & Animation Pipeline

Lohit World ships with an articulated **procedural 3D athletic trainer** (clothed in dark compression tee, tapered joggers, and sneakers with glowing muscle zones) so every exercise works immediately. Swap in your own rigged `.glb` avatar later with zero UI code changes:

1. **Source Photos:** Stand against a plain wall under **bright, even, flat lighting** wearing your clean athletic outfit (do not use dark red-tinted or black-and-white edits — shadows bake onto the 3D texture). Capture 1 front A-pose and 1 back A-pose, head-to-toe.
2. **Generate Mesh:** Upload to Tripo3D or Meshy and export a `.glb` (15k–35k triangles, 1024px–2048px textures).
3. **Auto-Rig (Free):** Upload to `mixamo.com`, place joint markers, select Standard 65-bone skeleton, and download **T-Pose / FBX Binary / With Skin**.
4. **Animations:** Download Mixamo loops (**Without Skin**, **30 fps**, **In Place**) or convert phone workout videos with Rokoko Vision / Plask Motion and polish looping + props in Blender. Export each clip as `.glb` (armature + animation only).
5. **Compress with Meshopt (not Draco):**
   ```bash
   npm install -g @gltf-transform/cli
   gltf-transform optimize raw-avatar.glb public/models/lohit-avatar.glb --compress meshopt --texture-compress webp --texture-size 1024
   gltf-transform resample raw-clip.glb t1.glb
   gltf-transform prune t1.glb t2.glb --keep-leaves
   gltf-transform quantize t2.glb t3.glb
   gltf-transform meshopt t3.glb public/models/clips/barbell-bench-press.glb --level high
   ```
6. **Activate:** Drop `lohit-avatar.glb` into `public/models/` and set the URL inside **Trainer Studio → Settings**.
