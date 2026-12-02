// this is for every piece of furniture
// add furniture here to add into catalog
// id = name of file
// name = name shown to user
// category = beds, seating, desks ADD MORE!!! 
// file = path to .glb model
// width =  size of longest side x/z NOT Y bcos it floats
// dims = size of text on card
// yOffset = if origin is off, manage it here (floating furniture)
// rotationY = (optional) degrees to turn a model that comes in crooked
// layer = "floor" for normal furniture, "wall" to hang it on a wall
//         (future: rug, surface)
// procedural = (lamps) name of a model built in code in lamps.js instead of a .glb file
//              layer "surface" = sits on top of tables/desks (see furniture.js)
// wallHeight = (wall items only) height of the item's center, default 2
// thumb =  the img path for the models (thumbnail) (optional auto loads anyways)

export const CATEGORIES = ["All", "Beds", "Seating", "Desks", "Storage", "Tables", "Decor", "Electronics", "Vanity", "Lighting"];
 
export const CATALOG = [
    {
        id: "bed-classic",
        name: "Classic Bed",
        category: "Beds",
        file: "./models/bed/bed.glb",
        width: 2.4,
        dims: "160 x 200 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "sofa-modern",
        name: "Modern Sofa",
        category: "Seating",
        file: "./models/sofa/sofa.glb",
        width: 2.5,
        dims: "220 x 90 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "chair-office",
        name: "Office Chair",
        category: "Seating",
        file: "./models/chair/office_chair.glb",
        width: 1,
        dims: "60 x 60 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "desk-computer",
        name: "Computer Desk",
        category: "Desks",
        file: "./models/desk/computer_desk.glb",
        width: 2,
        dims: "140 x 70 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "desk-wood",
        name: "Wooden Desk",
        category: "Desks",
        file: "./models/desk/desk_wood.glb",
        width: 1.8,
        dims: "120 x 60 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "storage-nightstand",
        name: "Night Stand",
        category: "Storage",
        file: "./models/storage/nightstand.glb",
        width: 0.75,
        dims: "50 x 40 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "storage-closet",
        name: "Closet",
        category: "Storage",
        file: "./models/storage/closet.glb",
        width: 1.8,
        dims: "120 x 60 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "storage-shelf",
        name: "Shelf",
        category: "Storage",
        file: "./models/storage/shelf.glb",
        width: 1.2,
        dims: "80 x 30 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "table-coffee",
        name: "Coffee Table",
        category: "Tables",
        file: "./models/table/coffee_table.glb",
        width: 1.5,
        dims: "100 x 60 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "decor-mirror",
        name: "Wall Mirror",
        category: "Decor",
        file: "./models/decor/mirror.glb",
        width: 0.8,
        dims: "55 x 70 cm",
        yOffset: 0,
        layer: "wall",
        wallHeight: 2.3 // height of its center (about 1.6 m)
    },
    {
        id: "electronics-flat-tv",
        name: "Flat Screen TV",
        category: "Electronics",
        file: "./models/electronics/flat_tv.glb", // by Alex Safayan (Poly Pizza)
        width: 1.75,
        dims: "122 x 72 cm",
        yOffset: 0,
        layer: "wall",
        wallHeight: 1.8 // center about 1.25 m up, good for watching from a sofa
    },
    {
        id: "bathroom-sink-mirrors",
        name: "Sink + Mirrors",
        category: "Vanity",
        file: "./models/bathroom/sink_mirrors.glb",
        width: 1.5,
        dims: "100 x 50 cm",
        yOffset: 0,
        rotationY: 161.25, // model file is built turned; straightens it + flips it to face the room
        layer: "floor"
    },
    {
        id: "lamp-floor",
        name: "Floor Lamp",
        category: "Lighting",
        procedural: "floor-lamp",
        width: 0.5,
        dims: "50 x 50 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "lamp-table",
        name: "Table Lamp",
        category: "Lighting",
        procedural: "table-lamp",
        width: 0.32,
        dims: "32 x 32 cm",
        yOffset: 0,
        layer: "surface"
    },
    {
        id: "lamp-globe",
        name: "Globe Lamp",
        category: "Lighting",
        procedural: "globe-lamp",
        width: 0.26,
        dims: "26 x 26 cm",
        yOffset: 0,
        layer: "surface"
    }
];
