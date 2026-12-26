// Centre, ground line, width and height in the 1000 × 468 town.
export const sites = {
  GRIFFIN_BASTION: [57, 154, 40, 46],
  GRIFFIN_TOWER: [163, 159, 92, 111],
  UPG_GRIFFIN_TOWER: [169, 159, 104, 128],
  BARRACKS: [305, 195, 50, 98],
  UPG_BARRACKS: [305, 195, 56, 111],
  GUARDHOUSE: [412, 208, 68, 87],
  UPG_GUARDHOUSE: [412, 208, 80, 104],
  ARCHERS_TOWER: [513, 218, 42, 75],
  UPG_ARCHERS_TOWER: [513, 218, 48, 101],
  PORTAL_OF_GLORY: [572, 90, 156, 63],
  UPG_PORTAL_OF_GLORY: [572, 90, 222, 80],
  CASTLE: [830, 232, 210, 197],
  LIGHTHOUSE: [720, 245, 50, 125],
  SHIPYARD: [678, 261, 77, 80],
  MAGE_GUILD_1: [962, 308, 61, 119],
  MAGE_GUILD_2: [962, 308, 61, 157],
  MAGE_GUILD_3: [962, 308, 61, 195],
  MAGE_GUILD_4: [962, 308, 61, 234],
  MAGE_GUILD_5: [962, 308, 61, 272],
  TAVERN: [59, 464, 116, 161],
  BROTHERHOOD_OF_THE_SWORD: [51, 332, 69, 100],
  TOWN_HALL: [183, 426, 174, 154],
  CITY_HALL: [183, 427, 210, 206],
  CAPITOL: [183, 427, 255, 248],
  TRAINING_GROUNDS: [417, 355, 338, 113],
  UPG_TRAINING_GROUNDS: [417, 355, 338, 129],
  STABLES: [581, 297, 124, 55],
  BLACKSMITH: [405, 458, 208, 131],
  MONASTERY: [759, 315, 148, 87],
  UPG_MONASTERY: [759, 315, 148, 109],
  RESOURCE_SILO: [652, 362, 47, 91],
  MARKETPLACE: [708, 456, 249, 85],
  VILLAGE_HALL: [183, 423, 136, 134],
  FORT: [832, 223, 132, 81],
  CITADEL: [838, 223, 155, 110]
}

export const wallSize = [120, 70]

// Left, top, width, height and stacking order for the terrain in front of buildings.
export const foreground = {
  RIDGE: [228, 166, 346, 64, 237],
  STREET: [675, 245, 325, 192, 335]
}

export const sizes = {
  ...sites,
  ...foreground,
  WALL: [0, 0, ...wallSize],
  GRIFFIN_CRAG: [0, 0, 170, 150]
}
