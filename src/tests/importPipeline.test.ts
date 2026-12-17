import { parseMarkdownManuscript, markdownToHtml, countWords } from '../imports/markdownParser';
import { convertDocxXmlToMarkdown, parseDocxFile } from '../imports/docxParser';
import { createZipArchive } from '../lib/zipWriter';
import type { Project } from '../types';

async function runImportPipelineVerification() {
  console.log('🧪 Iniciando verificación del Pipeline de Importación (Markdown & Word .docx)...');

  // --- Prueba 1: Parsing de Markdown estructurado con Actos, Capítulos y Escenas ---
  console.log('1️⃣ Verificando parser de Markdown con jerarquía completa...');
  const sampleMarkdown = `
# Crónicas del Abismo

# Acto I: El Llamado del Héroe

## Capítulo 1: Cenizas al Amanecer

### Escena 1: Las Puertas de Hierro
El viento soplaba furioso sobre las colinas de Valoria. **Kaelen** desenfundó su espada de plata.
—No podemos retroceder ahora —susurró *Lyra*, observando el horizonte en llamas.

> El verdadero coraje no es la ausencia de miedo, sino la voluntad de seguir adelante.

***

### Escena 2: La Emboscada
En el sendero sombrío, sombras encapuchadas rodearon el carruaje imperial.
El combate estalló en un instante de chispas y acero templado.

## Capítulo 2: La Ciudad Esmeralda

Las murallas de la capital se alzaban majestuosas bajo el sol poniente.
Miles de comerciantes abarrotaban el gran bazar central.
`;

  const parsedMd = parseMarkdownManuscript(sampleMarkdown, 'Test Book');

  if (parsedMd.title !== 'Crónicas del Abismo') {
    throw new Error(`Título incorrecto: esperado 'Crónicas del Abismo', obtenido '${parsedMd.title}'`);
  }

  if (parsedMd.acts.length !== 1 || parsedMd.acts[0].title !== 'Acto I: El Llamado del Héroe') {
    throw new Error(`Actos incorrectos: esperado 1 acto con título 'Acto I: El Llamado del Héroe', obtenido ${parsedMd.acts.length}`);
  }

  const act1 = parsedMd.acts[0];
  if (act1.chapters.length !== 2) {
    throw new Error(`Capítulos incorrectos: esperado 2, obtenido ${act1.chapters.length}`);
  }

  const chap1 = act1.chapters[0];
  if (chap1.scenes.length !== 2) {
    throw new Error(`Escenas en capítulo 1 incorrectas: esperado 2 (por separador ***), obtenido ${chap1.scenes.length}`);
  }

  // Verificar conversión HTML en la escena 1
  const sc1 = chap1.scenes[0];
  if (!sc1.content.includes('<strong>Kaelen</strong>')) {
    throw new Error('Fallo en formato negrita en conversión HTML');
  }
  if (!sc1.content.includes('<em>Lyra</em>')) {
    throw new Error('Fallo en formato cursiva en conversión HTML');
  }
  if (!sc1.content.includes('<blockquote><p>')) {
    throw new Error('Fallo en bloque de cita blockquote en conversión HTML');
  }

  if (parsedMd.totalWords <= 0) {
    throw new Error('El conteo total de palabras debe ser mayor que 0');
  }
  console.log(`   ✅ Markdown analizado con éxito: ${parsedMd.chapterCount} capítulos, ${parsedMd.totalWords} palabras.`);

  // --- Prueba 2: Parsing de Markdown continuo sin actos (heurística suave) ---
  console.log('2️⃣ Verificando parsing de documento continuo sin encabezados explícitos...');
  const plainMarkdown = `
Había una vez en un reino muy lejano un joven alquimista.
Dedicaba sus noches a descifrar manuscritos antiguos.
`;
  const parsedPlain = parseMarkdownManuscript(plainMarkdown, 'Historia Simple');
  if (parsedPlain.acts.length !== 1 || parsedPlain.acts[0].chapters.length !== 1 || parsedPlain.acts[0].chapters[0].scenes.length !== 1) {
    throw new Error('Fallo al estructurar texto continuo en Acto -> Capítulo -> Escena mínimos');
  }
  console.log('   ✅ Documentos planos estructurados correctamente sin fallos.');

  // --- Prueba 3: Parsing de Documentos Word (.docx) ---
  console.log('3️⃣ Verificando parser nativo de Microsoft Word (.docx)...');
  const sampleDocxXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:pStyle w:val="Title"/></w:pPr>
      <w:r><w:t>El Reino de los Cielos</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
      <w:r><w:t>Acto 1: La Revelación</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:pStyle w:val="Heading2"/></w:pPr>
      <w:r><w:t>Capítulo 1: El Portal</w:t></w:r>
    </w:p>
    <w:p>
      <w:r>
        <w:rPr><w:b/></w:rPr>
        <w:t>Kaelen</w:t>
      </w:r>
      <w:r><w:t> cruzó el umbral luminoso sin vacilar.</w:t></w:r>
    </w:p>
  </w:body>
</w:document>`;

  // Probar la conversión directa de XML de Word a Markdown
  const convertedMd = convertDocxXmlToMarkdown(sampleDocxXml);
  if (!convertedMd.includes('# El Reino de los Cielos') || !convertedMd.includes('## Capítulo 1: El Portal')) {
    throw new Error('Fallo en la conversión XML de Word a Markdown');
  }
  if (!convertedMd.includes('**Kaelen**')) {
    throw new Error('Fallo en la preservación de negrita en XML de Word');
  }

  // Empaquetar un .docx sintético válido en memoria y parsearlo con parseDocxFile
  const docxZipBlob = await createZipArchive([
    {
      name: 'word/document.xml',
      data: sampleDocxXml,
    },
    {
      name: '[Content_Types].xml',
      data: '<Types></Types>',
    },
  ]);

  const docxBuffer = await docxZipBlob.arrayBuffer();
  const parsedDocx = await parseDocxFile(docxBuffer, 'El Reino de los Cielos.docx');

  if (parsedDocx.title !== 'El Reino de los Cielos') {
    throw new Error(`Título de .docx incorrecto: obtenido '${parsedDocx.title}'`);
  }
  if (parsedDocx.acts[0].chapters[0].title !== 'Capítulo 1: El Portal') {
    throw new Error('Capítulo de .docx no extraído correctamente');
  }
  const docxScene = parsedDocx.acts[0].chapters[0].scenes[0];
  if (!docxScene.content.includes('<strong>Kaelen</strong>')) {
    throw new Error('Formato negrita no propagado al HTML final del .docx');
  }
  console.log(`   ✅ Documento Word (.docx) analizado con éxito: ${parsedDocx.title}, ${parsedDocx.totalWords} palabras.`);

  console.log('🎉 ¡Todas las pruebas del pipeline de importación pasaron con éxito!');
}

runImportPipelineVerification().catch((err) => {
  console.error('❌ Error en verificación:', err);
  process.exit(1);
});
