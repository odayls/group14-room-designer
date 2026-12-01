// this is for every piece of furniture
// add furniture here to add into catalog
// id = name of file
// name = name shown to user
// category = beds, seating, desks ADD MORE!!! 
// file = path to .glb model
// width =  size of longest side x/z NOT Y bcos it floats
// dims = size of text on card
// yOffset = if origin is off, manage it here (floating furniture)
// layer = future purpose -> rug, wall, surface currently floor for items.
// procedural = (lamps) name of a model built in code in lamps.js instead of a .glb file
//              layer "surface" = sits on top of tables/desks (see furniture.js)
// thumb =  the img path for the models (thumbnail) (optional auto loads anyways)

export const CATEGORIES = ["All", "Beds", "Seating", "Desks", "Tables", "Shelfs", "Lighting"];
 
export const CATALOG = [
    {
        id: "bed-classic",
        name: "Classic Bed",
        category: "Beds",
        file: "./models/bed/bed.glb",
        width: 3,
        dims: "160 x 200 cm",
        yOffset: -1,
        layer: "floor"
    },
    {
        id: "bed-twin",
        name: "Twin Bed",
        category: "Beds",
        file: "./models/bed/twin_bed.glb",
        width: 2,
        dims: "80 x 180 cm",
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
        id: "sofa-gray",
        name: "Gray Sofa",
        category: "Seating",
        file: "./models/sofa/other_sofa.glb",
        width: 2.5,
        dims: "210 x 80 cm",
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
        id: "dark-coffee-table",
        name: "Dark Wood Coffee Table",
        category: "Tables",
        file: "./models/table/dark_coffee_table.glb",
        width: 2,
        dims: "120 x 120 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "coffee-table",
        name: "Coffee Table",
        category: "Tables",
        file: "./models/table/coffee_table.glb",
        width: 2,
        dims: "120 x 120 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "side-table",
        name: "Side Table",
        category: "Tables",
        file: "./models/table/side_table.glb",
        width: .75,
        dims: "50 x 50 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "wood-table",
        name: "Wood Table",
        category: "Tables",
        file: "./models/table/wood_table.glb",
        width: 2,
        dims: "140 x 90 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "shelf-white",
        name: "White Shelf",
        category: "Shelfs",
        file: "./models/shelf/white_shelf.glb",
        width: 1.5,
        dims: "110 x 55 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "shelf-circular",
        name: "Circular Shelf",
        category: "Shelfs",
        file: "./models/shelf/circular_shelf.glb",
        width: 1.5,
        dims: "110 x 110 cm",
        yOffset: 0,
        layer: "floor"
    },
    {
        id: "shelf-wall",
        name: "Wall Shelf",
        category: "Shelfs",
        file: "./models/shelf/wall_shelf.glb",
        width: 1.5,
        dims: "110 x 45 cm",
        yOffset: 0,
        layer: "wall"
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
