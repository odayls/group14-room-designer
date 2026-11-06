TLDR how to run:
Import files into Visual Studio Code
Download Live Server Extension
Right click index and run with live server

Languages
HTML
CSS
JavaScript

Libraries: Three.js (3D graphics)

Files Description
index.html - Page layout which includes top bar, toolbar, and the catalog on the right.
style.css - styling
main.js - start
scene.js - camera renderer, lights, render loop
room.js - room size, floor, everything walls
furniture.js - add furniture function, collision, move, rotate, scale, delete
selection.js - mouse clicks and drag, outline, toolbar
roomresize.js - change room size
controls.js - connects buttons/sliders
catalog - the list of furniture (where furniture data is stored ->function in furniture.js)
ui.js - furniture cards, search bar, cat chips (the sub filter)
thumbnails.js - the preview cards
models - .glb models
textures - images for floors and wallpapers

How to add furniture - add .glb in models folder then add it in the catalog.js
Details on the information needed are commented in catalog.js
If its a new category of furniture make sure to add it to the categories list at the 
top of catalog.js

How to add a button - add button in html. connect in controls.js (initControls).
write your function in whatever file correlates to it.

How to add wallpaper - in room.js add new in wallpaperFiles. in index.html add them in wallpaper-select

NOTES:
Some furniture loads floating (beds especially) so I used a manual offset for
beds. It needs to be changed I just didn't have time to get to it. yOffset is set to -1 
but that likely won't work for all models. 

Also eventually we might add rugs and wall items
so there is a "layer" field that I planned to use for non-floor level items. 

The collision I currently have does sometimes still collide when rotated.

findAvailPos sometimes bugs out and doesn't let furniture load when there is space.

Currently models is separated into bed, chair, desk, sofa but i have chairs and sofa shown
as one type "seating". Either keep this or change it for clarity.

Flooring loads only one image (bcs i was just testing) so it needs to be modified so users
can choose between multiple flooring options

Wallpaper wraps around the walls outside and so does floor.
(Let's not judge my choice of wallpaper... I couldn't find any good pictures lol) 

Potential things to do (no particular order):
ADD MORE FURNITURE & DIFFERENT TYPES
ADD LIGHTING
ADD NON FLOOR LAYER ITEMS
ADD WALLPAPER OPTIONS AND TEXTURES
ADD FLOORING OPTIONS
IMPROVE UI AND TOOLBAR (color, font, placement)
FIX yOffset?
ADD WINDOWS
SAVE LOAD ROOM
UNDO REDO BUTTONS
OUTSIDE WALL BACKGROUND
DAY AND NIGHT FEATURE
.... anything else?





