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
// thumb =  the img path for the models (thumbnail) (optional auto loads anyways)

export const CATEGORIES = ["All", "Beds", "Seating", "Desks"];
 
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
    }
];