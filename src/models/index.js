import { sequelize } from '../config/db.js';
import { UsuarioModel } from './UsuarioModel.js';
import { RegiaoModel } from './RegiaoModel.js';
import { ClienteModel } from './ClienteModel.js';
import { CupomModel } from './CupomModel.js';
import { CategoriaModel } from './CategoriaModel.js';
import { VendedorModel } from './VendedorModel.js';
import { ProdutoModel } from './ProdutoModel.js';
import { PedidoModel } from './PedidoModel.js';
import { ItemPedidoModel } from './ItemPedidoModel.js';
import { PedidoCupomModel } from './PedidoCupomModel.js';

UsuarioModel.hasOne(ClienteModel, { foreignKey: 'usuario_id', as: 'cliente' });
ClienteModel.belongsTo(UsuarioModel, { foreignKey: 'usuario_id', as: 'usuario' });

UsuarioModel.hasOne(VendedorModel, { foreignKey: 'usuario_id', as: 'vendedor' });
VendedorModel.belongsTo(UsuarioModel, { foreignKey: 'usuario_id', as: 'usuario' });

RegiaoModel.hasMany(ClienteModel, { foreignKey: 'regiao_entrega_id', as: 'clientes' });
ClienteModel.belongsTo(RegiaoModel, { foreignKey: 'regiao_entrega_id', as: 'regiao' });

CategoriaModel.hasMany(ProdutoModel, { foreignKey: 'categoria_id', as: 'produtos' });
ProdutoModel.belongsTo(CategoriaModel, { foreignKey: 'categoria_id', as: 'categoria' });

VendedorModel.hasMany(ProdutoModel, { foreignKey: 'vendedor_id', as: 'produtos' });
ProdutoModel.belongsTo(VendedorModel, { foreignKey: 'vendedor_id', as: 'vendedor' });

// ---------- Pedidos (#13) ----------
// clientes 1 ── N pedidos
ClienteModel.hasMany(PedidoModel, { foreignKey: 'cliente_id', as: 'pedidos' });
PedidoModel.belongsTo(ClienteModel, { foreignKey: 'cliente_id', as: 'cliente' });

// pedidos 1 ── N itens_pedido
PedidoModel.hasMany(ItemPedidoModel, { foreignKey: 'pedido_id', as: 'itens' });
ItemPedidoModel.belongsTo(PedidoModel, { foreignKey: 'pedido_id', as: 'pedido' });

// produtos 1 ── N itens_pedido
ProdutoModel.hasMany(ItemPedidoModel, { foreignKey: 'produto_id', as: 'itensPedido' });
ItemPedidoModel.belongsTo(ProdutoModel, { foreignKey: 'produto_id', as: 'produto' });

// pedidos N ── N cupons, pela intermediária pedidos_cupons
PedidoModel.belongsToMany(CupomModel, {
  through: PedidoCupomModel,
  foreignKey: 'pedido_id',
  otherKey: 'cupom_id',
  as: 'cupons',
});
CupomModel.belongsToMany(PedidoModel, {
  through: PedidoCupomModel,
  foreignKey: 'cupom_id',
  otherKey: 'pedido_id',
  as: 'pedidos',
});
// acesso direto aos vínculos (para ler e gravar valor_desconto_aplicado)
PedidoModel.hasMany(PedidoCupomModel, { foreignKey: 'pedido_id', as: 'vinculosCupons' });
PedidoCupomModel.belongsTo(PedidoModel, { foreignKey: 'pedido_id', as: 'pedido' });
PedidoCupomModel.belongsTo(CupomModel, { foreignKey: 'cupom_id', as: 'cupom' });

export {
  sequelize,
  UsuarioModel,
  RegiaoModel,
  ClienteModel,
  CupomModel,
  CategoriaModel,
  VendedorModel,
  ProdutoModel,
  PedidoModel,
  ItemPedidoModel,
  PedidoCupomModel,
};
