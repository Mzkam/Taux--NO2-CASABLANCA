// TP 2 : NO2 — région Casablanca-Settat (Maroc)
// Zone = buffer (toujours valide) ; provinces GAUL dans cette emprise

var region = ee.FeatureCollection('FAO/GAUL/2015/level1')
  .filter(ee.Filter.eq('ADM0_NAME', 'Morocco'))
  .filter(ee.Filter.stringContains('ADM1_NAME', 'Casablanca'));

print('Région ADM1 :', region);

var zone = ee.Geometry.Point([-7.61, 33.57]).buffer(55000);
print('Aire zone (km²) :', zone.area().divide(1e6));

var provinces = ee.FeatureCollection('FAO/GAUL/2015/level2')
  .filter(ee.Filter.eq('ADM0_NAME', 'Morocco'))
  .filterBounds(zone);

print('Unités administratives trouvées :', provinces.size());
Map.centerObject(zone, 8);
Map.addLayer(zone, {color: 'yellow'}, 'Zone Casablanca-Settat', true);
Map.addLayer(region, {color: 'white'}, 'Région ADM1', false);
Map.addLayer(provinces, {color: 'black'}, 'Provinces et préfectures');

var collection = ee.ImageCollection('COPERNICUS/S5P/OFFL/L3_NO2')
  .filterBounds(zone)
  .filterDate('2023-01-01', '2025-01-01')
  .select('tropospheric_NO2_column_number_density');

print('Nombre d’images :', collection.size());

var no2 = collection.mean().clip(zone);

var vis = {
  min: 0,
  max: 0.0002,
  palette: ['000080', '0000FF', '00FFFF', '00FF00', 'FFFF00', 'FF8000', 'FF0000']
};

Map.addLayer(no2, vis, 'NO2 moyen - Casablanca-Settat');

print('Moyenne NO2 Casablanca-Settat :', no2.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: zone,
  scale: 1113.2,
  maxPixels: 1e13
}));

var statistiques = no2.reduceRegions({
  collection: provinces,
  reducer: ee.Reducer.mean(),
  scale: 1113.2
});

print('NO2 par unité administrative :', statistiques);

print(ui.Chart.feature.byFeature(statistiques, 'ADM2_NAME', 'mean')
  .setChartType('ColumnChart')
  .setOptions({
    title: 'NO2 moyen par province/préfecture',
    hAxis: {title: 'Unité administrative', slantedText: true},
    vAxis: {title: 'NO2 (mol/m²)'},
    legend: {position: 'none'}
  }));

var janvier = collection.filterDate('2024-01-01', '2024-02-01').mean().clip(zone);
var juillet = collection.filterDate('2024-07-01', '2024-08-01').mean().clip(zone);

Map.addLayer(janvier, vis, 'NO2 - janvier 2024', false);
Map.addLayer(juillet, vis, 'NO2 - juillet 2024', false);

Export.image.toDrive({
  image: no2,
  description: 'NO2_Casablanca_Settat_2024',
  folder: 'GEE_TROPOMI',
  region: zone,
  scale: 1113.2,
  maxPixels: 1e13
});

Export.table.toDrive({
  collection: statistiques,
  description: 'Statistiques_NO2_Casablanca_Settat',
  folder: 'GEE_TROPOMI',
  fileFormat: 'CSV'
});
