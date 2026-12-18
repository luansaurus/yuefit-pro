# Checklist Manual — Perfis, Rotas e Cookie `yf_active`

Use os usuários já existentes no ambiente (sem criar e-mails novos).

| # | Cenário | Passos rápidos | Resultado esperado |
|---|---|---|---|
| 1 | **Só aluno** | Faça login com conta apenas `student` e acesse `/hub` (ou após login). | Entra direto em `/{slug}/student`, sem passar pelo hub. |
| 2 | **Aluno + personal (mesma academia)** | Faça login com conta `student` + `personal` na mesma academia; troque para **Aluno** no `ProfileSwitcher`; dê F5 (`reload`). | Entra no personal por padrão; após trocar, continua em `/{slug}/student` pelo cookie `yf_active`. |
| 3 | **Admin em 2 academias** | Faça login com conta `admin` em 2 academias ativas e abra `/hub`. | Hub lista ambas as academias com acesso admin. |
| 4 | **Super admin** | Faça login com `super_admin`, abra `/hub`, clique em **Entrar como admin** em uma academia. | Hub exibe o card de Super Admin e todas as academias; troca e entra em `/{slug}/admin`. |
| 5 | **Bloqueio de rota por URL** | Como aluno, digite `/{slug}/admin` e depois `/{slug}/trainer` na barra de endereço. | Redirecionado para a home permitida (sem renderizar o painel restrito). |
| 6 | **Cookie `yf_active` adulterado** | Altere/corrompa o valor de `yf_active` no DevTools (JSON inválido, role inexistente ou academia sem vínculo) e recarregue. | Cookie é ignorado; fallback seguro para perfil válido (ou `/hub`). |
| 7 | **Header por perfil (desktop)** | Navegue como `student`, `personal`, `admin` e `super_admin`. | Cada header exibe exatamente os itens previstos para o perfil ativo. |
| 8 | **Mobile (360px)** | Em viewport `360x800`, alterne entre os perfis. | Tab bar inferior exibe apenas os itens/ações do perfil ativo, sem estouro horizontal. |
| 9 | **Logout** | Clique em **Sair** / logout e inspecione cookies no DevTools. | Sessão encerrada e cookie `yf_active` removido/limpo. |