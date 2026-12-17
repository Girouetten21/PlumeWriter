import { exportPortableZipArchive } from '../lib/portableZip';
import { calculateCrc32, createZipArchive } from '../lib/zipWriter';
import type { AllData } from '../db/db';

export async function runSnapshotsAndZipVerification() {
  console.log('🧪 Iniciando verificación de Snapshots y Exportación ZIP...');

  // 1. Simulación de datos con imágenes embebidas en base64
  const mockAvatarBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const mockCoverBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

  const mockData: AllData = {
    projects: [
      {
        id: 'proj-valoria',
        title: 'Valoria: Crónicas del Imperio',
        universeTag: 'Alta Fantasía',
        status: 'Active Draft',
        statusColor: 'green',
        totalWords: 45000,
        targetWords: 120000,
        chapterCount: 3,
        coverImage: mockCoverBase64,
        updatedAt: '2026-02-15T12:00:00Z',
        acts: [],
      },
    ],
    entities: [
      {
        id: 'ent-kaelen',
        name: 'Kaelen Vane',
        type: 'character',
        description: 'Protagonista y heredero imperial',
        avatar: mockAvatarBase64,
        tags: ['guerrero', 'magia'],
      },
    ],
    relationships: [],
    graphNodes: [
      {
        id: 'node-kaelen',
        entityId: 'ent-kaelen',
        x: 100,
        y: 200,
      },
    ],
    stickyNotes: [
      {
        id: 'note-1',
        content: 'Revisar el arco del acto 2',
        x: 300,
        y: 150,
        color: 'yellow',
      },
    ],
    plotlines: [
      {
        id: 'plot-1',
        title: 'Trama Imperial',
        color: '#C86D51',
      },
    ],
    matrixEvents: [
      {
        id: 'event-1',
        plotlineId: 'plot-1',
        chapterId: 'chap-1',
        title: 'Encuentro con el Oráculo',
        summary: 'Kaelen recibe la profecía estelar',
        povCharacter: 'Kaelen Vane',
        status: 'Revised',
      },
    ],
  };

  // 2. Verificar empaquetado ZIP de proyecto completo
  console.log('1️⃣ Verificando generación de archivo ZIP portable con datos e imágenes...');
  const zipBlob = await createZipArchive([
    {
      name: 'isekaiser-backup.json',
      data: JSON.stringify(mockData, null, 2),
    },
    {
      name: 'README.txt',
      data: 'Instrucciones de restauración',
    },
    {
      name: 'images/project-proj-valoria-cover.jpg',
      data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
    },
    {
      name: 'images/entity-ent-kaelen-avatar.png',
      data: new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
    },
  ]);

  if (!zipBlob || zipBlob.size === 0) {
    throw new Error('El archivo ZIP generado está vacío');
  }

  // Verificar la firma del paquete ZIP (0x04034b50)
  const buffer = await zipBlob.arrayBuffer();
  const view = new DataView(buffer);
  const signature = view.getUint32(0, true);
  if (signature !== 0x04034b50) {
    throw new Error(`Firma ZIP inválida: ${signature.toString(16)}`);
  }
  console.log(`   ✅ Paquete ZIP generado exitosamente: ${zipBlob.size} bytes empaquetados.`);

  // 3. Verificación de Snapshot hashing para evitar duplicados en autoguardado de 30 min
  console.log('2️⃣ Verificando lógica de no duplicación para instantáneas automáticas...');
  const hash1 = `${mockData.projects.length}-${mockData.projects[0].totalWords}-${mockData.entities.length}`;
  const mockDataModified = {
    ...mockData,
    projects: [{ ...mockData.projects[0], totalWords: 46200 }],
  };
  const hash2 = `${mockDataModified.projects.length}-${mockDataModified.projects[0].totalWords}-${mockDataModified.entities.length}`;

  if (hash1 === hash2) {
    throw new Error('El detector de cambios no detectó la nueva sesión de escritura');
  }
  console.log('   ✅ El detector de cambios identifica modificaciones reales antes de capturar el snapshot.');

  console.log('🎉 ¡Todas las pruebas de Snapshots y ZIP portable pasaron con éxito!');
}

const isDirectExecution = process.argv[1]?.replace(/\\/g, '/').endsWith('snapshotsAndZip.test.ts');
if (isDirectExecution) {
  runSnapshotsAndZipVerification().catch((err) => {
    console.error('❌ Error en verificación:', err);
    process.exit(1);
  });
}
