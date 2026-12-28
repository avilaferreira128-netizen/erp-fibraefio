# ERP Fibra & Fio

Site de gestão da loja: pedidos, bolsas, produção, materiais, financeiro e preço ideal.
O site fica no GitHub Pages. Os dados ficam numa Planilha Google, no seu Drive.
Nenhum dado de cliente e nenhuma senha ficam neste repositório.

## 1. Preparar a planilha (uma vez)

1. Crie uma planilha em <https://sheets.new> com o nome **ERP Fibra & Fio**.
2. Abra **Extensões > Apps Script**. Apague o que estiver lá e cole todo o conteúdo de `google/Codigo.gs`. Salve.
3. No alto, escolha a função **configurar** e clique em **Executar**. Autorize com a sua conta. Se o Google disser que não verificou o app, clique em **Avançado** e siga: o app é este código que você colou.
4. No **Registro de execução** aparece `SENHA DO ERP`. Guarde essa senha.
5. Clique em **Implantar > Nova implantação**, tipo **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
6. Copie o endereço que termina em `/exec`.

"Qualquer pessoa" permite que o site fale com a planilha. Os dados só saem com a senha, e depois de 8 erros a entrada trava por 15 minutos. A planilha em si continua privada: não a compartilhe com link público.

## 2. Colocar o site no ar

1. Crie um repositório **público** no GitHub (no plano grátis, o Pages só funciona em repositório público).
2. Em **Add file > Upload files**, envie tudo que está dentro desta pasta, com as subpastas.
3. Em **Settings > Pages**, escolha **Deploy from a branch**, `main` e `/ (root)`. Salve.
4. Em alguns minutos o endereço do site aparece nessa mesma tela.

Opcional: em `js/config.js`, cole o endereço `/exec` entre as aspas. O site passa a pedir só a senha em cada aparelho. **Nunca escreva a senha nesse arquivo.**

## 3. Dia a dia

- **TikTok Shop:** no Seller Center, exporte os pedidos e use **Pedidos > Importar do TikTok**. Repetir o arquivo não duplica nada: só atualiza situação e rastreio.
- **Estoque:** a venda tira a bolsa. Marcar a produção como pronta põe a bolsa e gasta os materiais.
- **Lucro e caixa são diferentes:** o lucro conta a venda no dia em que ela acontece; o caixa conta quando o dinheiro cai.
- **Planilha:** evite mudar os nomes das abas e das colunas. Para desfazer algo, use **Arquivo > Histórico de versões**.

## Problemas comuns

- **Esqueci a senha:** no Apps Script, rode a função `novaSenha`.
- **"A planilha não respondeu como esperado":** confira se a implantação está para **Qualquer pessoa**.
- **Mudei o Codigo.gs e nada aconteceu:** em **Implantar > Gerenciar implantações**, edite e escolha **Nova versão**. O endereço continua o mesmo.
