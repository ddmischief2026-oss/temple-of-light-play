'use strict';

// The floor's column zero is the entrance. The first wall column is closest to the floor.
function templeFloorSnapshot(depth) {
    const columns = depth + 9, layoutId = 'floor-' + 16 * columns;
    const surface = (id, kind, start, count) => ({ id, kind, rowStart: 0, rowCount: 16, columnStart: start, columnCount: count });
    const layout = {
        id: layoutId, name: 16 * columns + ' 格', rows: 16, columns, orientation: 'native',
        tileIdScheme: 'serpentine-column', tileIdBase: 1, tileSizeMeters: 0.25,
        surfaces: [surface('floor', 'floor', 0, depth), surface('display-wall', 'upright-display', depth, 9)],
    };
    const tiles = Array.from({ length: 16 * columns }, (_, index) => {
        const column = Math.floor(index / 16);
        return { tileId: index + 1, row: column % 2 ? index % 16 : 15 - index % 16, column,
            enabled: true, isDown: false, requestedRgb: [0, 0, 0], deviceReadbackRgb: null };
    });
    // The compact profile enumerates columns by row, the long profile enumerates by tile ID.
    if (depth === 16) tiles.sort((a, b) => a.column - b.column || a.row - b.row);
    return { configuration: { layout, layoutId, rows: 16, columns, name: '本機試玩' }, tiles,
        inputRunning: true, outputMode: 'simulation', sampledAt: '' };
}
